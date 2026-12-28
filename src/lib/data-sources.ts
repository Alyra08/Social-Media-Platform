import crypto from "node:crypto";
import { META_VERSION } from "./integrations/adapters";
import { and, desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { accountMetrics, accounts, adMetrics, audienceSnapshots, postMetrics, posts, webMetrics } from "@/db/schema";

/** Marks posts created only to preview the analytics (removed by "Clear test data"). */
const TEST_MARK = "analytics-test-data";
import { adapterFor, ADAPTERS, credentialsFor, oauthReady, upsertAccount } from "./integrations/registry";
import { syncMetrics } from "./analytics";
import { emailReady } from "./email";
import { getSetting, logActivity, setSetting } from "./system";
import { KEYS } from "./keys";
import { CATEGORY_LABELS } from "./brand/brief";

/** A key's Settings label without its bracketed note, e.g. "Meta ad account ID". */
const keyLabel = (env: string) => (KEYS.find((k) => k.name === env)?.label ?? env.replace(/_/g, " ")).replace(/\s*\(.*\)$/, "");

/**
 * Data sources ("plug-ins") that feed the Analytics page, and the sync that pulls them in.
 *  - Organic: each connected social account (posts, account totals, audience).
 *  - Paid: each ads account (spend and results per campaign per day).
 *  - Website: Google Analytics 4 (visits and key events from social).
 * Every figure comes from an official API. Sandbox rows are flagged and only shown as test data.
 */

export type SourceStatus = "live" | "ready" | "needs-keys" | "needs-connection" | "not-available";
export type DataSource = {
  key: string;
  group: "Organic social" | "Paid advertising" | "Website and email";
  name: string;
  provides: string[];
  status: SourceStatus;
  detail: string;
  setupHref: string;
  lastSync?: string | null;
  docs?: string;
};

const ORGANIC: { platform: string; provides: string[]; note?: string }[] = [
  { platform: "instagram", provides: ["Followers and growth", "Reach, views, profile visits, website taps", "Post likes, comments, shares, saves", "Age, gender, cities, online hours"] },
  { platform: "facebook", provides: ["Page followers", "Reach and views", "Post engagement"] },
  { platform: "tiktok", provides: ["Followers", "Video views, watch time, completion", "Likes, comments, shares"], note: "Needs the TikTok Business API (Display and Research scopes)." },
  { platform: "linkedin", provides: ["Company page followers", "Impressions and clicks", "Reactions, comments, reposts"], note: "Needs the Community Management API on the LinkedIn app." },
  { platform: "pinterest", provides: ["Followers", "Impressions, saves, outbound clicks"] },
  { platform: "youtube", provides: ["Subscribers", "Views, watch time, average view duration"], note: "Uses the YouTube Analytics API." },
  { platform: "threads", provides: ["Followers", "Views, likes, replies, reposts"] },
  { platform: "x", provides: ["Followers", "Impressions and engagements"], note: "X only returns post metrics on paid API plans." },
  { platform: "bluesky", provides: ["Followers", "Likes, reposts, replies"], note: "Bluesky has no analytics API: public counts only." },
];

type AdSource = { key: string; name: string; envs: string[]; needsAccount?: string; provides: string[]; docs: string; fetch?: (db: Db, since: Date) => Promise<number> };

export const AD_SOURCES: AdSource[] = [
  {
    key: "meta",
    name: "Meta Ads (Facebook and Instagram)",
    envs: ["META_AD_ACCOUNT_ID"],
    needsAccount: "facebook|instagram",
    provides: ["Spend, impressions, reach, frequency", "Clicks, CTR, CPC, CPM", "Results, cost per result, leads", "Purchase value and ROAS", "Per campaign, per day"],
    docs: "https://developers.facebook.com/docs/marketing-api/insights",
    fetch: syncMetaAds,
  },
  { key: "tiktok", name: "TikTok Ads", envs: ["TIKTOK_ADVERTISER_ID"], provides: ["Spend, impressions, clicks, CTR", "Conversions and cost per conversion", "Video views and 2s/6s views"], docs: "https://business-api.tiktok.com/portal/docs" },
  { key: "linkedin", name: "LinkedIn Ads", envs: ["LINKEDIN_AD_ACCOUNT_ID"], provides: ["Spend, impressions, clicks, CTR", "Leads from lead-gen forms, cost per lead"], docs: "https://learn.microsoft.com/linkedin/marketing/integrations/ads-reporting/ads-reporting" },
  { key: "pinterest", name: "Pinterest Ads", envs: ["PINTEREST_AD_ACCOUNT_ID"], provides: ["Spend, impressions, saves, outbound clicks", "Conversions and ROAS"], docs: "https://developers.pinterest.com/docs/api/v5/ad_accounts-analytics" },
  { key: "google", name: "Google Ads (YouTube)", envs: ["GOOGLE_ADS_CUSTOMER_ID", "GOOGLE_ADS_DEVELOPER_TOKEN"], provides: ["Spend, views, view rate, CPV", "Clicks, conversions, ROAS"], docs: "https://developers.google.com/google-ads/api/docs/start" },
];

const lastSyncKey = (k: string) => `sync:${k}`;

/** Everything that can feed Analytics, with its status and what to do next. */
export async function dataSources(db: Db): Promise<DataSource[]> {
  const accs = await db.select().from(accounts);
  const syncs = (await getSetting(db, "dataSourceSyncs")) ?? {};
  const out: DataSource[] = [];
  for (const o of ORGANIC) {
    const a = ADAPTERS[o.platform];
    const live = accs.find((x) => x.platform === o.platform && x.mode === "live" && x.status === "connected");
    const sandbox = accs.find((x) => x.platform === o.platform && x.mode === "sandbox");
    const status: SourceStatus = live ? "live" : !a ? "not-available" : !oauthReady(a) ? "needs-keys" : "needs-connection";
    out.push({
      key: `organic:${o.platform}`,
      group: "Organic social",
      name: a?.name ?? o.platform,
      provides: o.provides,
      status,
      detail: live
        ? `Connected as ${live.handle}.${a?.fetchAccountInsights ? "" : " Post results only for now; account totals need this network's insights API."}`
        : status === "needs-keys"
          ? `Add the ${a?.name} developer app keys first.${o.note ? ` ${o.note}` : ""}`
          : status === "not-available"
            ? (o.note ?? "Not available.")
            : `Connect the SBF account.${sandbox ? " A sandbox test account is set up." : ""}${o.note ? ` ${o.note}` : ""}`,
      setupHref: status === "needs-keys" ? "/settings#keys" : "/integrations",
      lastSync: syncs[lastSyncKey(`organic:${o.platform}`)] ?? null,
      docs: a?.docsUrl,
    });
  }
  for (const s of AD_SOURCES) {
    const keysOk = s.envs.every((e) => process.env[e]);
    const accountOk = !s.needsAccount || accs.some((x) => s.needsAccount!.split("|").includes(x.platform) && x.mode === "live" && x.status === "connected");
    const status: SourceStatus = !s.fetch ? (keysOk ? "ready" : "needs-keys") : !keysOk ? "needs-keys" : !accountOk ? "needs-connection" : "live";
    out.push({
      key: `ads:${s.key}`,
      group: "Paid advertising",
      name: s.name,
      provides: s.provides,
      status,
      detail:
        status === "live"
          ? "Pulling spend and results every hour."
          : status === "needs-keys"
            ? `Add the ${s.envs.map(keyLabel).join(" and the ")} in Settings.`
            : status === "needs-connection"
              ? "Connect Instagram or Facebook (with the ads permission) in Integrations."
              : "Keys saved. Reporting from this network is the next connector to switch on.",
      setupHref: status === "needs-connection" ? "/integrations" : "/settings#keys",
      lastSync: syncs[lastSyncKey(`ads:${s.key}`)] ?? null,
      docs: s.docs,
    });
  }
  const ga = Boolean(process.env.GA4_PROPERTY_ID && process.env.GA4_SERVICE_ACCOUNT_JSON);
  out.push({
    key: "web:ga4",
    group: "Website and email",
    name: "Google Analytics 4",
    provides: ["Visits from each social network", "Engaged sessions and new visitors", "Key events: Sunday note sign-ups, RSVPs, purchases", "Conversion rate from social"],
    status: ga ? "live" : "needs-keys",
    detail: ga ? "Pulling visits and key events from social every hour." : "Add the GA4 property ID and a service account key in Settings. Tag links with UTMs (the studio adds them) so visits are credited to each post.",
    setupHref: "/settings#keys",
    lastSync: syncs[lastSyncKey("web:ga4")] ?? null,
    docs: "https://developers.google.com/analytics/devguides/reporting/data/v1",
  });
  out.push({
    key: "web:email",
    group: "Website and email",
    name: "Sunday note (Resend)",
    provides: ["Subscribers and growth", "Sends"],
    status: emailReady() ? "live" : "needs-keys",
    detail: emailReady() ? "Subscribers are counted in the studio." : "Add the Resend key in Settings to send the Sunday note. Sign-ups are already collected.",
    setupHref: "/settings#keys",
  });
  return out;
}

async function markSynced(db: Db, key: string) {
  const cur = (await getSetting(db, "dataSourceSyncs")) ?? {};
  await setSetting(db, "dataSourceSyncs", { ...cur, [lastSyncKey(key)]: new Date().toISOString() });
}

/* ───────────── Organic: account totals and audience ───────────── */

export async function syncAccounts(db: Db) {
  const accs = await db.select().from(accounts).where(eq(accounts.status, "connected"));
  let n = 0;
  for (const acc of accs) {
    const adapter = adapterFor(acc.mode === "sandbox" ? "sandbox" : acc.platform);
    if (!adapter) continue;
    const sandbox = acc.mode === "sandbox";
    try {
      if (adapter.fetchAccountInsights) {
        const last = await db.query.accountMetrics.findFirst({ where: eq(accountMetrics.accountId, acc.id), orderBy: desc(accountMetrics.date) });
        const since = last ? new Date(`${last.date}T00:00:00Z`) : new Date(Date.now() - 89 * 86400_000);
        const days = await adapter.fetchAccountInsights(credentialsFor(acc), since);
        let prevFollowers = last?.followers ?? 0;
        for (const d of days) {
          const existing = await db.query.accountMetrics.findFirst({ where: and(eq(accountMetrics.accountId, acc.id), eq(accountMetrics.date, d.date)) });
          const followers = d.followers ?? existing?.followers ?? prevFollowers;
          const row = {
            followers,
            newFollowers: d.newFollowers ?? existing?.newFollowers ?? Math.max(0, followers - prevFollowers),
            unfollows: d.unfollows ?? existing?.unfollows ?? 0,
            reach: d.reach ?? existing?.reach ?? 0,
            impressions: d.impressions ?? existing?.impressions ?? 0,
            profileVisits: d.profileVisits ?? existing?.profileVisits ?? 0,
            websiteClicks: d.websiteClicks ?? existing?.websiteClicks ?? 0,
          };
          if (existing) await db.update(accountMetrics).set(row).where(eq(accountMetrics.id, existing.id));
          else await db.insert(accountMetrics).values({ accountId: acc.id, date: d.date, isSandbox: sandbox, ...row });
          prevFollowers = followers || prevFollowers;
        }
      }
      if (adapter.fetchAudience) {
        const today = new Date().toISOString().slice(0, 10);
        const [have] = await db.select({ id: audienceSnapshots.id }).from(audienceSnapshots).where(and(eq(audienceSnapshots.accountId, acc.id), eq(audienceSnapshots.date, today))).limit(1);
        if (!have) await db.insert(audienceSnapshots).values({ accountId: acc.id, date: today, data: await adapter.fetchAudience(credentialsFor(acc)), isSandbox: sandbox });
      }
      await markSynced(db, `organic:${acc.platform}`);
      n++;
    } catch (e) {
      await db.update(accounts).set({ lastError: `Analytics: ${e instanceof Error ? e.message : String(e)}`.slice(0, 500) }).where(eq(accounts.id, acc.id));
      await logActivity(db, "analytics:accounts", "failed", `${acc.platform}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return n;
}

/* ───────────── Paid: Meta Marketing API ───────────── */

const CONVERSION_ACTIONS = ["purchase", "offsite_conversion.fb_pixel_purchase", "complete_registration", "offsite_conversion.fb_pixel_complete_registration", "lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"];
const sumActions = (list: { action_type: string; value: string }[] | undefined, types: string[]) => (list ?? []).filter((a) => types.includes(a.action_type)).reduce((s, a) => s + Number(a.value || 0), 0);

async function syncMetaAds(db: Db, since: Date): Promise<number> {
  const id = (process.env.META_AD_ACCOUNT_ID ?? "").replace(/^act_/, "");
  const acc = (await db.select().from(accounts).where(and(eq(accounts.mode, "live"), eq(accounts.status, "connected")))).find((a) => a.platform === "facebook" || a.platform === "instagram");
  if (!id || !acc) return 0;
  const token = credentialsFor(acc).accessToken;
  const range = JSON.stringify({ since: since.toISOString().slice(0, 10), until: new Date().toISOString().slice(0, 10) });
  const fields = "campaign_id,campaign_name,objective,spend,impressions,reach,clicks,inline_link_clicks,actions,action_values,video_play_actions,account_currency";
  let url: string | undefined = `https://graph.facebook.com/${META_VERSION}/act_${id}/insights?level=campaign&time_increment=1&limit=500&fields=${fields}&time_range=${encodeURIComponent(range)}&access_token=${token}`;
  let n = 0;
  type Row = { campaign_id: string; campaign_name: string; objective?: string; date_start: string; spend?: string; impressions?: string; reach?: string; clicks?: string; inline_link_clicks?: string; actions?: { action_type: string; value: string }[]; action_values?: { action_type: string; value: string }[]; video_play_actions?: { action_type: string; value: string }[]; account_currency?: string };
  while (url) {
    const res = await fetch(url);
    const j = (await res.json()) as { data?: Row[]; paging?: { next?: string }; error?: { message: string } };
    if (!res.ok || j.error) throw new Error(`Meta Ads: ${j.error?.message ?? res.status}`);
    for (const r of j.data ?? []) {
      await upsertAd(db, {
        platform: "meta",
        adAccountId: id,
        campaignId: r.campaign_id,
        campaignName: r.campaign_name,
        objective: r.objective ?? null,
        date: r.date_start,
        currency: r.account_currency ?? "AUD",
        spend: Number(r.spend ?? 0),
        impressions: Number(r.impressions ?? 0),
        reach: Number(r.reach ?? 0),
        clicks: Number(r.clicks ?? 0),
        linkClicks: Number(r.inline_link_clicks ?? 0),
        conversions: sumActions(r.actions, CONVERSION_ACTIONS),
        conversionValue: sumActions(r.action_values, ["purchase", "offsite_conversion.fb_pixel_purchase"]),
        leads: Math.round(sumActions(r.actions, ["lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"])),
        videoViews: Math.round(sumActions(r.video_play_actions, ["video_view"])),
        isSandbox: false,
      });
      n++;
    }
    url = j.paging?.next;
  }
  return n;
}

async function upsertAd(db: Db, row: typeof adMetrics.$inferInsert) {
  await db
    .insert(adMetrics)
    .values(row)
    .onConflictDoUpdate({ target: [adMetrics.platform, adMetrics.campaignId, adMetrics.date, adMetrics.isSandbox], set: { ...row, updatedAt: new Date() } });
}

export async function syncAds(db: Db) {
  let n = 0;
  for (const s of AD_SOURCES) {
    if (!s.fetch || !s.envs.every((e) => process.env[e])) continue;
    try {
      const since = new Date(Date.now() - 35 * 86400_000); // ads results are restated for a few days; re-pull the recent month
      n += await s.fetch(db, since);
      await markSynced(db, `ads:${s.key}`);
    } catch (e) {
      await logActivity(db, `analytics:ads`, "failed", `${s.name}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return n;
}

/* ───────────── Website: Google Analytics 4 Data API ───────────── */

async function gaToken(): Promise<string> {
  const key = JSON.parse(process.env.GA4_SERVICE_ACCOUNT_JSON ?? "{}") as { client_email?: string; private_key?: string };
  if (!key.client_email || !key.private_key) throw new Error("The Google Analytics key isn't a service account JSON key.");
  const now = Math.floor(Date.now() / 1000);
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({ iss: key.client_email, scope: "https://www.googleapis.com/auth/analytics.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(key.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }) });
  const j = (await res.json()) as { access_token?: string; error_description?: string };
  if (!j.access_token) throw new Error(`Google sign-in failed: ${j.error_description ?? res.status}`);
  return j.access_token;
}

export async function syncGa4(db: Db) {
  const property = process.env.GA4_PROPERTY_ID;
  if (!property || !process.env.GA4_SERVICE_ACCOUNT_JSON) return 0;
  try {
    const token = await gaToken();
    const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        dateRanges: [{ startDate: "35daysAgo", endDate: "today" }],
        dimensions: [{ name: "date" }, { name: "sessionSource" }, { name: "sessionMedium" }],
        metrics: [{ name: "sessions" }, { name: "engagedSessions" }, { name: "newUsers" }, { name: "keyEvents" }],
        dimensionFilter: { filter: { fieldName: "sessionDefaultChannelGroup", inListFilter: { values: ["Organic Social", "Paid Social"] } } },
        limit: 10000,
      }),
    });
    const j = (await res.json()) as { rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[]; error?: { message: string } };
    if (!res.ok || j.error) throw new Error(`Google Analytics: ${j.error?.message ?? res.status}`);
    let n = 0;
    for (const r of j.rows ?? []) {
      const [d, source, medium] = r.dimensionValues.map((x) => x.value);
      const [sessions, engaged, newUsers, keyEvents] = r.metricValues.map((x) => Number(x.value));
      const date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
      const row = { date, source: source.toLowerCase().replace(/^(l|m)\.facebook\.com$/, "facebook").replace(/^(l\.)?instagram\.com$/, "instagram"), medium, sessions, engagedSessions: engaged, newUsers, keyEvents, isSandbox: false };
      await db.insert(webMetrics).values(row).onConflictDoUpdate({ target: [webMetrics.date, webMetrics.source, webMetrics.medium, webMetrics.isSandbox], set: row });
      n++;
    }
    await markSynced(db, "web:ga4");
    return n;
  } catch (e) {
    await logActivity(db, "analytics:ga4", "failed", e instanceof Error ? e.message : String(e));
    return 0;
  }
}

/** One sync for everything Analytics shows. Runs on a schedule and from "Sync now". */
export async function syncAllAnalytics(db: Db) {
  await syncMetrics(db);
  const [accountsSynced, adRows, webRows] = [await syncAccounts(db), await syncAds(db), await syncGa4(db)];
  await setSetting(db, "analyticsSyncedAt", new Date().toISOString());
  await logActivity(db, "analytics:sync", "ok", `${accountsSynced} accounts, ${adRows} ad rows, ${webRows} website rows`);
  return { accountsSynced, adRows, webRows };
}

/* ───────────── Test data (clearly labelled) ───────────── */

/** Fill the paid and website sections with labelled sandbox data so the dashboard can be previewed. */
export async function loadSandboxAnalytics(db: Db) {
  const campaigns = [
    { id: "sbx-circle", name: "[Test] Brisbane circle sign-ups", objective: "OUTCOME_LEADS", spend: 22 },
    { id: "sbx-note", name: "[Test] Sunday note growth", objective: "OUTCOME_ENGAGEMENT", spend: 14 },
    { id: "sbx-retreat", name: "[Test] Retreat waitlist", objective: "OUTCOME_SALES", spend: 31 },
  ];
  for (let i = 34; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    for (const c of campaigns) {
      const spend = +(c.spend * (0.7 + Math.random() * 0.6)).toFixed(2);
      const impressions = Math.round(spend * (60 + Math.random() * 40));
      const clicks = Math.round(impressions * (0.008 + Math.random() * 0.012));
      const conversions = Math.round(clicks * (0.05 + Math.random() * 0.1));
      await upsertAd(db, { platform: "meta", adAccountId: "sandbox", campaignId: c.id, campaignName: c.name, objective: c.objective, date, currency: "AUD", spend, impressions, reach: Math.round(impressions * 0.72), clicks, linkClicks: Math.round(clicks * 0.8), conversions, conversionValue: c.id === "sbx-retreat" ? conversions * 180 : 0, leads: c.id === "sbx-circle" ? conversions : 0, videoViews: Math.round(impressions * 0.2), isSandbox: true });
    }
    for (const source of ["instagram", "facebook", "linkedin", "pinterest"]) {
      const sessions = Math.round((source === "instagram" ? 60 : source === "facebook" ? 30 : 10) * (0.6 + Math.random() * 0.8));
      const row = { date, source, medium: "social", sessions, engagedSessions: Math.round(sessions * (0.5 + Math.random() * 0.2)), newUsers: Math.round(sessions * 0.6), keyEvents: Math.round(sessions * (0.03 + Math.random() * 0.04)), isSandbox: true };
      await db.insert(webMetrics).values(row).onConflictDoUpdate({ target: [webMetrics.date, webMetrics.source, webMetrics.medium, webMetrics.isSandbox], set: row });
    }
  }
  // Test posts with results (status "test_data", never queued or published), so engagement and best-time charts fill.
  await db.delete(posts).where(eq(posts.designConcept, TEST_MARK));
  const cats = Object.keys(CATEGORY_LABELS);
  for (let i = 0; i < 36; i++) {
    const hour = [7, 8, 12, 13, 18, 19, 20, 21][i % 8];
    const at = new Date(Date.now() - (1 + i * 2.4) * 86400_000);
    at.setUTCHours(hour - 10, 0, 0, 0);
    const platform = i % 3 === 0 ? "facebook" : "instagram";
    const [p] = await db
      .insert(posts)
      .values({ platform, format: "post", category: cats[i % cats.length], treatment: "inspirational", hook: `[Test] Sample post ${i + 1}`, caption: "Test data for the analytics preview.", callToAction: "Join the circle", status: "test_data", isDemo: true, publishedAt: at, designConcept: TEST_MARK })
      .returning();
    const evening = hour >= 18 ? 1.5 : 1;
    const reach = Math.round((800 + Math.random() * 1500) * evening);
    await db.insert(postMetrics).values({ postId: p.id, platform, isSandbox: true, reach, impressions: Math.round(reach * 1.5), likes: Math.round(reach * (0.03 + Math.random() * 0.03) * evening), comments: Math.round(reach * 0.005 * evening), shares: Math.round(reach * (0.004 + Math.random() * 0.006)), saves: Math.round(reach * (0.008 + Math.random() * 0.01)), clicks: Math.round(reach * 0.006), profileVisits: Math.round(reach * 0.02), views: 0 });
  }
  // Account totals and audience: sandbox test accounts (added if there are none yet).
  const sandboxes = await db.select().from(accounts).where(eq(accounts.mode, "sandbox"));
  if (!sandboxes.length) {
    for (const platform of ["instagram", "facebook"]) await upsertAccount(db, platform, { accessToken: "sandbox", handle: `@sbf-sandbox-${platform}` }, null, undefined, "sandbox");
  }
  await syncAccounts(db);
}

export async function clearSandboxAnalytics(db: Db) {
  await db.delete(posts).where(eq(posts.designConcept, TEST_MARK));
  await db.delete(adMetrics).where(eq(adMetrics.isSandbox, true));
  await db.delete(webMetrics).where(eq(webMetrics.isSandbox, true));
  await db.delete(accountMetrics).where(eq(accountMetrics.isSandbox, true));
  await db.delete(audienceSnapshots).where(eq(audienceSnapshots.isSandbox, true));
}

