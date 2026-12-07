import { and, gte, lte } from "drizzle-orm";
import type { Db } from "@/db/client";
import { accountMetrics, accounts, adMetrics, audienceSnapshots, interactions, webMetrics, type AudienceData, type Breakdown } from "@/db/schema";
import { postPerformance, type PostPerf } from "./analytics";
import { getSetting } from "./system";
import { PLATFORM_LABEL } from "@/components/ui";

/**
 * Everything the Analytics page shows, computed from stored API data only.
 * Mode: "real" when any real (API) data exists; otherwise "test" if labelled sandbox data exists;
 * otherwise "empty". Real and test data are never mixed.
 */

const DAY = 86400_000;
const BNE = 10 * 3600_000;
const day = (d: Date) => new Date(d.getTime() + BNE).toISOString().slice(0, 10);
const sum = <T>(rows: T[], f: (r: T) => number) => rows.reduce((a, r) => a + (f(r) || 0), 0);
const ratio = (a: number, b: number) => (b ? a / b : 0);

export type Kpi = { key: string; label: string; value: number; prev: number | null; format: "int" | "pct" | "money" | "ratio"; hint: string };
export type DashMode = "real" | "test" | "empty";

export type Dashboard = Awaited<ReturnType<typeof dashboard>>;

export async function dashboard(db: Db, opts: { days: number; forceTest?: boolean }) {
  const to = new Date();
  const from = new Date(to.getTime() - opts.days * DAY);
  const prevFrom = new Date(from.getTime() - opts.days * DAY);
  const growthFrom = new Date(to.getTime() - 190 * DAY);

  const [accs, acctRowsAll, adRowsAll, webRowsAll, audRows, ints, syncedAt] = await Promise.all([
    db.select().from(accounts),
    db.select().from(accountMetrics).where(gte(accountMetrics.date, day(growthFrom))),
    db.select().from(adMetrics).where(gte(adMetrics.date, day(prevFrom))),
    db.select().from(webMetrics).where(gte(webMetrics.date, day(prevFrom))),
    db.select().from(audienceSnapshots),
    db.select({ category: interactions.category, receivedAt: interactions.receivedAt, isSandbox: interactions.isSandbox }).from(interactions).where(and(gte(interactions.receivedAt, prevFrom), lte(interactions.receivedAt, to))),
    getSetting(db, "analyticsSyncedAt"),
  ]);
  const [realPosts, realPrevPosts] = await Promise.all([postPerformance(db, from, to, false), postPerformance(db, prevFrom, from, false)]);

  const anyReal = realPosts.length + realPrevPosts.length + acctRowsAll.filter((r) => !r.isSandbox).length + adRowsAll.filter((r) => !r.isSandbox).length + webRowsAll.filter((r) => !r.isSandbox).length > 0;
  const anyTest = acctRowsAll.some((r) => r.isSandbox) || adRowsAll.some((r) => r.isSandbox) || webRowsAll.some((r) => r.isSandbox);
  const mode: DashMode = opts.forceTest && anyTest ? "test" : anyReal ? "real" : anyTest ? "test" : "empty";
  const keep = <T extends { isSandbox: boolean }>(rows: T[]) => rows.filter((r) => (mode === "test" ? r.isSandbox : !r.isSandbox));

  const acctRows = keep(acctRowsAll);
  const adRows = keep(adRowsAll);
  const webRows = keep(webRowsAll);
  const posts = mode === "test" ? await postPerformance(db, from, to, true) : realPosts;
  const prevPosts = mode === "test" ? await postPerformance(db, prevFrom, from, true) : realPrevPosts;
  const accById = new Map(accs.map((a) => [a.id, a]));
  const platformOf = (accountId: string) => {
    const a = accById.get(accountId);
    return a ? (a.mode === "sandbox" ? a.platform : a.platform) : "other";
  };

  const fromD = day(from);
  const prevD = day(prevFrom);
  const inPeriod = (d: string) => d > fromD;
  const inPrev = (d: string) => d > prevD && d <= fromD;

  /* ── Followers ── */
  const byAccount = new Map<string, typeof acctRows>();
  for (const r of acctRows) byAccount.set(r.accountId, [...(byAccount.get(r.accountId) ?? []), r]);
  let followersNow = 0;
  let followersStart = 0;
  for (const rows of byAccount.values()) {
    rows.sort((a, b) => a.date.localeCompare(b.date));
    followersNow += rows.at(-1)?.followers ?? 0;
    followersStart += [...rows].reverse().find((r) => r.date <= fromD)?.followers ?? rows[0]?.followers ?? 0;
  }
  const net = (rows: typeof acctRows) => sum(rows, (r) => r.newFollowers - r.unfollows);
  const acctNow = acctRows.filter((r) => inPeriod(r.date));
  const acctPrev = acctRows.filter((r) => inPrev(r.date));

  /* ── Reach etc: account totals when the network reports them, otherwise post totals ── */
  const postSum = (list: PostPerf[], f: (p: PostPerf) => number) => sum(list, f);
  const acctReach = sum(acctNow, (r) => r.reach);
  const reachNow = acctReach || postSum(posts, (p) => p.reach);
  const reachPrev = sum(acctPrev, (r) => r.reach) || postSum(prevPosts, (p) => p.reach);
  const impNow = sum(acctNow, (r) => r.impressions) || postSum(posts, (p) => p.impressions);
  const impPrev = sum(acctPrev, (r) => r.impressions) || postSum(prevPosts, (p) => p.impressions);
  const eng = (list: PostPerf[]) => postSum(list, (p) => p.likes + p.comments + p.shares + p.saves);
  const postReach = (list: PostPerf[]) => postSum(list, (p) => p.reach || p.impressions);

  const kpis: Kpi[] = [
    { key: "followers", label: "Total followers", value: followersNow, prev: followersStart || null, format: "int", hint: "Across every connected account" },
    { key: "engagement", label: "Total engagement", value: eng(posts), prev: eng(prevPosts), format: "int", hint: "Likes, comments, shares and saves" },
    { key: "reach", label: "Total reach", value: reachNow, prev: reachPrev, format: "int", hint: "Accounts that saw your content" },
    { key: "impressions", label: "Total impressions", value: impNow, prev: impPrev, format: "int", hint: "Times your content was shown" },
    { key: "rate", label: "Engagement rate", value: ratio(eng(posts), postReach(posts)), prev: ratio(eng(prevPosts), postReach(prevPosts)), format: "pct", hint: "Engagements ÷ reach" },
    { key: "net", label: "Net new followers", value: net(acctNow), prev: net(acctPrev), format: "int", hint: "New followers minus unfollows" },
    { key: "visits", label: "Profile visits", value: sum(acctNow, (r) => r.profileVisits) || postSum(posts, (p) => p.profileVisits), prev: sum(acctPrev, (r) => r.profileVisits) || postSum(prevPosts, (p) => p.profileVisits), format: "int", hint: "People who opened your profile" },
    { key: "clicks", label: "Website clicks", value: sum(acctNow, (r) => r.websiteClicks) + postSum(posts, (p) => p.clicks), prev: sum(acctPrev, (r) => r.websiteClicks) + postSum(prevPosts, (p) => p.clicks), format: "int", hint: "Link and website taps" },
  ];

  /* ── Audience growth: net new followers per month (last 6 months) ── */
  const months: { key: string; label: string; value: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(to.getTime() + BNE);
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - i);
    const key = d.toISOString().slice(0, 7);
    months.push({ key, label: d.toLocaleDateString("en-AU", { month: "short", timeZone: "UTC" }), value: net(acctRows.filter((r) => r.date.startsWith(key))) });
  }

  /* ── Daily reach, this period vs the previous one (same unit, one axis) ── */
  const reachByDay = new Map<string, number>();
  for (const r of acctRows) reachByDay.set(r.date, (reachByDay.get(r.date) ?? 0) + r.reach);
  if (!acctReach) for (const p of [...posts, ...prevPosts]) if (p.publishedAt) reachByDay.set(day(p.publishedAt), (reachByDay.get(day(p.publishedAt)) ?? 0) + p.reach);
  const daily = Array.from({ length: opts.days }, (_, i) => {
    const d = new Date(from.getTime() + (i + 1) * DAY);
    const p = new Date(prevFrom.getTime() + (i + 1) * DAY);
    return { date: day(d), label: d.toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "Australia/Brisbane" }), value: reachByDay.get(day(d)) ?? 0, prev: reachByDay.get(day(p)) ?? 0 };
  });

  /* ── Engagement by day of the week (posts published) ── */
  const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const wd = (d: Date) => (new Date(d.getTime() + BNE).getUTCDay() + 6) % 7;
  const byWeekday = WEEK.map((label, i) => {
    const list = posts.filter((p) => p.publishedAt && wd(p.publishedAt) === i);
    return { label, value: ratio(eng(list), postReach(list)), n: list.length };
  });

  /* ── Best time to post: weekday × 3-hour block, average engagement rate ── */
  const BLOCKS = ["12am", "3am", "6am", "9am", "12pm", "3pm", "6pm", "9pm"];
  const history = mode === "test" ? await postPerformance(db, new Date(to.getTime() - 120 * DAY), to, true) : await postPerformance(db, new Date(to.getTime() - 120 * DAY), to, false);
  const heat = WEEK.map((label, i) => ({
    label,
    cells: BLOCKS.map((b, j) => {
      const list = history.filter((p) => p.publishedAt && wd(p.publishedAt) === i && Math.floor(new Date(p.publishedAt.getTime() + BNE).getUTCHours() / 3) === j);
      return { label: b, value: list.length ? ratio(eng(list), postReach(list)) : null, n: list.length };
    }),
  }));

  /* ── Audience: the latest snapshot per account, combined (percentages averaged by account) ── */
  const latestAud = new Map<string, AudienceData>();
  for (const s of audRows.filter((r) => (mode === "test" ? r.isSandbox : !r.isSandbox)).sort((a, b) => a.date.localeCompare(b.date))) latestAud.set(s.accountId, s.data);
  const merge = (k: keyof Omit<AudienceData, "activeHours">): Breakdown => {
    const out: Breakdown = {};
    for (const a of latestAud.values()) {
      const b = a[k] ?? {};
      const total = Object.values(b).reduce((x, y) => x + y, 0) || 1;
      for (const [key, v] of Object.entries(b)) out[key] = (out[key] ?? 0) + (v / total) * 100;
    }
    const n = latestAud.size || 1;
    return Object.fromEntries(Object.entries(out).map(([key, v]) => [key, v / n]));
  };
  const activeHours = (() => {
    const all = [...latestAud.values()].map((a) => a.activeHours).filter((h): h is number[] => Array.isArray(h) && h.length === 24);
    if (!all.length) return null;
    return Array.from({ length: 24 }, (_, h) => all.reduce((s, a) => s + a[h], 0) / all.length);
  })();
  const audience = latestAud.size ? { age: merge("age"), gender: merge("gender"), countries: merge("countries"), cities: merge("cities"), activeHours } : null;

  /* ── Sentiment of comments and messages ── */
  const intsNow = ints.filter((i) => (mode === "test" ? true : !i.isSandbox) && i.receivedAt > from && i.category !== "spam");
  const POS = ["positive", "experience"];
  const NEG = ["negative", "complaint"];
  const sentiment = {
    positive: intsNow.filter((i) => POS.includes(i.category)).length,
    neutral: intsNow.filter((i) => !POS.includes(i.category) && !NEG.includes(i.category)).length,
    negative: intsNow.filter((i) => NEG.includes(i.category)).length,
  };

  /* ── Per platform ── */
  const platforms = new Map<string, { followers: number; net: number; reach: number; engagements: number; postReach: number; posts: number; spend: number }>();
  const pf = (k: string) => {
    const r = platforms.get(k) ?? { followers: 0, net: 0, reach: 0, engagements: 0, postReach: 0, posts: 0, spend: 0 };
    platforms.set(k, r);
    return r;
  };
  for (const [accountId, rows] of byAccount) {
    const r = pf(platformOf(accountId));
    r.followers += rows.at(-1)?.followers ?? 0;
    r.net += net(rows.filter((x) => inPeriod(x.date)));
    r.reach += sum(rows.filter((x) => inPeriod(x.date)), (x) => x.reach);
  }
  for (const p of posts) {
    const r = pf(p.platform);
    r.engagements += p.likes + p.comments + p.shares + p.saves;
    r.postReach += p.reach || p.impressions;
    r.posts++;
    if (!acctReach) r.reach += p.reach;
  }
  const adNow = adRows.filter((r) => inPeriod(r.date));
  const adPrev = adRows.filter((r) => inPrev(r.date));
  for (const a of adNow) {
    const k = a.platform === "meta" ? "facebook" : a.platform;
    pf(k).spend += a.spend;
  }
  const platformRows = [...platforms.entries()].map(([platform, r]) => ({ platform, ...r, rate: ratio(r.engagements, r.postReach) })).sort((a, b) => b.followers - a.followers || b.reach - a.reach);

  /* ── Paid advertising ── */
  const paid = (rows: typeof adRows) => {
    const spend = sum(rows, (r) => r.spend);
    const impressions = sum(rows, (r) => r.impressions);
    const clicks = sum(rows, (r) => r.clicks);
    const linkClicks = sum(rows, (r) => r.linkClicks);
    const conversions = sum(rows, (r) => r.conversions);
    const value = sum(rows, (r) => r.conversionValue);
    const leads = sum(rows, (r) => r.leads);
    const reach = sum(rows, (r) => r.reach);
    return { spend, impressions, reach, clicks, linkClicks, conversions, value, leads, ctr: ratio(clicks, impressions), cpc: ratio(spend, clicks), cpm: ratio(spend, impressions) * 1000, cpa: ratio(spend, conversions), roas: ratio(value, spend), cpl: ratio(spend, leads), frequency: ratio(impressions, reach) };
  };
  const paidNow = paid(adNow);
  const paidPrev = paid(adPrev);
  const campaigns = [...new Set(adNow.map((r) => r.campaignId))]
    .map((id) => {
      const rows = adNow.filter((r) => r.campaignId === id);
      return { id, name: rows[0].campaignName, platform: rows[0].platform, objective: rows[0].objective, ...paid(rows) };
    })
    .sort((a, b) => b.spend - a.spend);
  const spendDaily = daily.map((d) => ({ label: String(Number(d.date.slice(8))), value: sum(adNow.filter((r) => r.date === d.date), (r) => r.spend) }));
  const currency = adNow[0]?.currency ?? "AUD";

  /* ── Website from social (GA4) ── */
  const web = (rows: typeof webRows) => {
    const sessions = sum(rows, (r) => r.sessions);
    const keyEvents = sum(rows, (r) => r.keyEvents);
    return { sessions, engaged: sum(rows, (r) => r.engagedSessions), newUsers: sum(rows, (r) => r.newUsers), keyEvents, engagedRate: ratio(sum(rows, (r) => r.engagedSessions), sessions), convRate: ratio(keyEvents, sessions) };
  };
  const webNowRows = webRows.filter((r) => inPeriod(r.date));
  const webNow = web(webNowRows);
  const webPrev = web(webRows.filter((r) => inPrev(r.date)));
  const webBySource = [...new Set(webNowRows.map((r) => r.source))].map((s) => ({ source: s, ...web(webNowRows.filter((r) => r.source === s)) })).sort((a, b) => b.sessions - a.sessions);

  /* ── A daily series for every headline number (drives the hero chart), same rules as the totals ── */
  const add = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + (v || 0));
  const acctBy = (f: (r: (typeof acctRows)[number]) => number) => {
    const m = new Map<string, number>();
    for (const r of acctRows) add(m, r.date, f(r));
    return m;
  };
  const allPosts = [...posts, ...prevPosts];
  const postBy = (f: (p: PostPerf) => number) => {
    const m = new Map<string, number>();
    for (const p of allPosts) if (p.publishedAt) add(m, day(p.publishedAt), f(p));
    return m;
  };
  const followersBy = new Map<string, number>();
  for (const rows of byAccount.values()) {
    let last = 0;
    let j = 0;
    for (let t = prevFrom.getTime() + DAY; t <= to.getTime() + DAY / 2; t += DAY) {
      const k = day(new Date(t));
      while (j < rows.length && rows[j].date <= k) last = rows[j++].followers;
      add(followersBy, k, last);
    }
  }
  const engBy = postBy((p) => p.likes + p.comments + p.shares + p.saves);
  const postReachBy = postBy((p) => p.reach || p.impressions);
  const rateBy = new Map([...engBy].map(([k, v]) => [k, ratio(v, postReachBy.get(k) ?? 0)]));
  const visitsBy = sum(acctRows, (r) => r.profileVisits) ? acctBy((r) => r.profileVisits) : postBy((p) => p.profileVisits);
  const clicksBy = acctBy((r) => r.websiteClicks);
  for (const [k, v] of postBy((p) => p.clicks)) add(clicksBy, k, v);
  const impBy = sum(acctRows, (r) => r.impressions) ? acctBy((r) => r.impressions) : postBy((p) => p.impressions);
  const seriesOf = (m: Map<string, number>) => daily.map((d, i) => ({ label: d.label, value: m.get(d.date) ?? 0, prev: m.get(day(new Date(prevFrom.getTime() + (i + 1) * DAY))) ?? 0 }));
  const series: Record<string, { label: string; value: number; prev: number }[]> = {
    followers: seriesOf(followersBy),
    engagement: seriesOf(engBy),
    reach: daily.map(({ label, value, prev }) => ({ label, value, prev })),
    impressions: seriesOf(impBy),
    rate: seriesOf(rateBy),
    net: seriesOf(acctBy((r) => r.newFollowers - r.unfollows)),
    visits: seriesOf(visitsBy),
    clicks: seriesOf(clicksBy),
  };

  /* ── What stands out: plain statements drawn only from the numbers above ── */
  const highlights: { label: string; value: string; detail: string }[] = [];
  const movers = kpis.filter((k) => k.prev && k.format !== "pct" && k.key !== "net").map((k) => ({ k, change: (k.value - k.prev!) / Math.abs(k.prev!) }));
  const best = movers.sort((a, b) => b.change - a.change)[0];
  if (best && best.change > 0) highlights.push({ label: "Biggest gain", value: `${best.k.label.replace(/^Total (.)/, (_, c: string) => c.toUpperCase())} up ${(best.change * 100).toFixed(0)}%`, detail: `Compared with the ${opts.days} days before` });
  const slot = heat.flatMap((r) => r.cells.map((c) => ({ day: r.label, ...c }))).filter((c) => c.value !== null && c.n >= 2).sort((a, b) => b.value! - a.value!)[0];
  const DAYNAME: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
  if (slot) highlights.push({ label: "Best time to post", value: `${DAYNAME[slot.day]}, ${slot.label}`, detail: `${(slot.value! * 100).toFixed(1)}% engagement rate across ${slot.n} posts` });
  const topPlatform = platformRows.filter((p) => p.posts >= 2).sort((a, b) => b.rate - a.rate)[0];
  if (topPlatform) highlights.push({ label: "Strongest platform", value: PLATFORM_LABEL[topPlatform.platform] ?? topPlatform.platform, detail: `${(topPlatform.rate * 100).toFixed(1)}% engagement rate from ${topPlatform.posts} posts` });
  if (adNow.length && paidNow.value) highlights.push({ label: "Paid return", value: `${paidNow.roas.toFixed(2)}× back on ad spend`, detail: `Across ${campaigns.length} ${campaigns.length === 1 ? "campaign" : "campaigns"}` });
  else if (webNowRows.length) highlights.push({ label: "Website visits from social", value: webNow.sessions.toLocaleString("en-AU"), detail: `${webNow.keyEvents} sign-ups and key events` });

  const fmtDay = (d: Date) => d.toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "Australia/Brisbane" });

  return {
    mode,
    days: opts.days,
    range: `${fmtDay(new Date(from.getTime() + DAY))} to ${fmtDay(to)}`,
    series,
    highlights,
    syncedAt: syncedAt || null,
    kpis,
    months,
    daily,
    byWeekday,
    heat,
    audience,
    sentiment,
    platformRows,
    paid: adNow.length ? { now: paidNow, prev: adPrev.length ? paidPrev : null, campaigns, spendDaily, currency } : null,
    web: webNowRows.length ? { now: webNow, prev: webPrev.sessions ? webPrev : null, bySource: webBySource } : null,
    topPosts: [...posts].filter((p) => p.reach || p.impressions).sort((a, b) => b.engagementRate - a.engagementRate).slice(0, 5),
    postCount: posts.length,
  };
}
