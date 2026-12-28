import crypto from "node:crypto";
import type { AccountCredentials, AccountDay, PlatformAdapter, PublishInput, PublishResult } from "./types";

/**
 * Official-API adapters. Each adapter is self-contained so new networks can be added by
 * writing one object and registering it in registry.ts — no other code changes needed.
 *
 * IMPORTANT: live publishing requires developer apps approved by each network (client IDs,
 * secrets, review of publishing permissions). Until those credentials are added these adapters
 * are inactive and the Integrations page shows what is needed.
 */

async function http<T>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  const res = await fetch(url, { ...init, headers, body });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`${res.status} ${res.statusText}: ${text.slice(0, 400)}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return (text ? JSON.parse(text) : {}) as T;
}

/** The network was never reached (studio offline), so nothing can have gone out. */
const neverSent = (e: unknown) => ["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ENETUNREACH"].includes((e as { cause?: { code?: string } }).cause?.code ?? "");
const statusOf = (e: unknown) => (e as { status?: number }).status ?? 0;

/** A step that can't have put anything live: safe to try again. */
const failed = (e: unknown): PublishResult => {
  if (e instanceof MaybeLive) return { kind: "failed", error: e.message, retryable: false };
  const status = statusOf(e);
  return { kind: "failed", error: e instanceof Error ? e.message : String(e), retryable: status === 0 || status === 429 || status >= 500 };
};

class MaybeLive extends Error {}
/** The step that puts a post live. If the answer is lost, it may be out already, so it's never sent twice. */
async function goLive<T>(network: string, send: () => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (e) {
    const status = statusOf(e);
    if (neverSent(e) || (status >= 400 && status < 500)) throw e;
    throw new MaybeLive(`${network} stopped answering while this was going out. Look at ${network} first: it may already be live.`);
  }
}

/** Without a public web address the network can't collect the picture, so the owner posts it by hand. */
const needsImage = (network: string, input: PublishInput): PublishResult | null =>
  input.imageUrl ? null : { kind: "manual", instructions: `${network} collects pictures from a public web address, and the studio is still on your computer. Save the picture, copy the caption, post it in ${network}, then paste the link back here.` };

/** A Facebook login can manage several Pages. Never guess which one is SBF's. */
type Page = { id: string; name: string; access_token?: string; instagram_business_account?: { id: string } };
export function choosePage(pages: Page[]): Page {
  const wanted = process.env.META_PAGE_ID?.trim();
  if (wanted) {
    const p = pages.find((x) => x.id === wanted);
    if (!p) throw new Error("The Page ID in Settings isn't one this Facebook login manages.");
    return p;
  }
  if (pages.length === 0) throw new Error("No Facebook Page found for this login. Make the SBF Page first, and tick it when Facebook asks what to share.");
  if (pages.length === 1) return pages[0];
  const sbf = pages.filter((x) => /simply\s*being\s*female|\bsbf\b/i.test(x.name));
  if (sbf.length === 1) return sbf[0];
  throw new Error(`This login manages ${pages.length} Pages (${pages.map((x) => `${x.name}: ${x.id}`).join(", ")}). Add the right ID as "Facebook Page ID" in Settings, then connect again.`);
}

/* ───────────── Meta: Instagram (Graph API content publishing) ───────────── */
/** v25 runs until 29 July 2028 (Meta's changelog, read 28 December 2026). */
export const META_VERSION = "v25.0";
const GRAPH = `https://graph.facebook.com/${META_VERSION}`;

/** Instagram prepares the picture first, and publishing too early is refused. */
async function containerReady(id: string, token: string, wait = 2000) {
  for (let i = 0; i < 15; i++) {
    const { status_code: s } = await http<{ status_code?: string }>(`${GRAPH}/${id}?fields=status_code&access_token=${token}`);
    if (!s || s === "FINISHED") return;
    if (s === "ERROR" || s === "EXPIRED") throw Object.assign(new Error("Instagram couldn't use this picture. Check that the studio's web address is open to the public."), { status: 400 });
    await new Promise((r) => setTimeout(r, wait));
  }
  throw new Error("Instagram is still preparing the picture.");
}

export const instagram: PlatformAdapter = {
  id: "instagram",
  name: "Instagram",
  auth: "oauth",
  oauth: {
    authorizeUrl: `https://www.facebook.com/${META_VERSION}/dialog/oauth`,
    tokenUrl: `${GRAPH}/oauth/access_token`,
    // ads_read is added by the registry only once an ad account ID is saved: Meta refuses a sign-in that asks for more than the app has.
    scopes: ["instagram_basic", "instagram_content_publish", "instagram_manage_comments", "instagram_manage_insights", "pages_show_list", "pages_read_engagement", "business_management"],
    clientIdEnv: "META_APP_ID",
    clientSecretEnv: "META_APP_SECRET",
  },
  // A post holds one approved picture, so a carousel is posted by hand: sending it would leave out every slide after the cover.
  directFormats: ["post"],
  docsUrl: "https://developers.facebook.com/docs/instagram-platform/content-publishing",
  async identify(token) {
    const pages = await http<{ data: Page[] }>(`${GRAPH}/me/accounts?fields=name,instagram_business_account&access_token=${token}`);
    const ig = choosePage(pages.data.some((p) => p.instagram_business_account) ? pages.data.filter((p) => p.instagram_business_account) : pages.data).instagram_business_account;
    if (!ig) throw new Error("That Facebook Page has no Instagram professional account linked to it. Link them in Instagram first.");
    const me = await http<{ username: string }>(`${GRAPH}/${ig.id}?fields=username&access_token=${token}`);
    return { externalId: ig.id, handle: `@${me.username}` };
  },
  async publish(creds, input) {
    if (!this.directFormats.includes(input.format)) return manual("Instagram", input.format);
    const noImg = needsImage("Instagram", input);
    if (noImg) return noImg;
    try {
      const container = await http<{ id: string }>(`${GRAPH}/${creds.externalId}/media`, {
        method: "POST",
        json: { image_url: input.imageUrl, caption: input.caption, alt_text: input.altText ?? undefined, access_token: creds.accessToken },
      });
      await containerReady(container.id, creds.accessToken);
      const pub = await goLive("Instagram", () => http<{ id: string }>(`${GRAPH}/${creds.externalId}/media_publish`, { method: "POST", json: { creation_id: container.id, access_token: creds.accessToken } }));
      // It's live now: failing to fetch the link must not look like a failed publish, or a retry would post it twice.
      const media = await http<{ permalink?: string }>(`${GRAPH}/${pub.id}?fields=permalink&access_token=${creds.accessToken}`).catch(() => ({ permalink: undefined }));
      return { kind: "published", externalId: pub.id, url: media.permalink ?? `https://www.instagram.com/${creds.handle.replace("@", "")}/` };
    } catch (e) {
      return failed(e);
    }
  },
  async fetchMetrics(creds, id) {
    const r = await http<{ data: { name: string; values?: { value: number }[]; total_value?: { value: number } }[] }>(
      `${GRAPH}/${id}/insights?metric=reach,likes,comments,shares,saved,views&access_token=${creds.accessToken}`,
    );
    const v = (n: string) => r.data.find((d) => d.name === n)?.values?.[0]?.value ?? r.data.find((d) => d.name === n)?.total_value?.value ?? 0;
    return { reach: v("reach"), likes: v("likes"), comments: v("comments"), shares: v("shares"), saves: v("saved"), views: v("views") };
  },
  async fetchInteractions(creds, since) {
    const media = await http<{ data: { id: string; timestamp: string }[] }>(`${GRAPH}/${creds.externalId}/media?fields=id,timestamp&limit=20&access_token=${creds.accessToken}`);
    const out = [];
    for (const m of media.data) {
      const c = await http<{ data: { id: string; text: string; username: string; timestamp: string }[] }>(`${GRAPH}/${m.id}/comments?fields=id,text,username,timestamp&access_token=${creds.accessToken}`);
      for (const x of c.data) if (new Date(x.timestamp) > since) out.push({ externalId: x.id, kind: "comment" as const, author: x.username, text: x.text, postExternalId: m.id, receivedAt: new Date(x.timestamp) });
    }
    return out;
  },
  async reply(creds, id, text) {
    await http(`${GRAPH}/${id}/replies`, { method: "POST", json: { message: text, access_token: creds.accessToken } });
  },
  /** Account insights (instagram_manage_insights): reach per day, new followers per day, followers today, profile views and website taps. */
  async fetchAccountInsights(creds, since) {
    const ig = creds.externalId;
    const t = creds.accessToken;
    const s = Math.floor(Math.max(since.getTime(), Date.now() - 29 * 86400_000) / 1000);
    const u = Math.floor(Date.now() / 1000);
    type Series = { data: { name: string; values?: { value: number; end_time: string }[]; total_value?: { value: number } }[] };
    const days = new Map<string, AccountDay>();
    const day = (iso: string) => {
      const k = iso.slice(0, 10);
      const d = days.get(k) ?? { date: k };
      days.set(k, d);
      return d;
    };
    // One at a time: Instagram refuses follower_count for accounts under 100 followers, and one refusal fails the whole request.
    const none = { data: [] } as Series;
    const daily = await Promise.all(["reach", "follower_count"].map((m) => http<Series>(`${GRAPH}/${ig}/insights?metric=${m}&period=day&since=${s}&until=${u}&access_token=${t}`).catch(() => none)));
    for (const m of daily.flatMap((d) => d.data)) for (const v of m.values ?? []) day(v.end_time)[m.name === "reach" ? "reach" : "newFollowers"] = v.value;
    const today = new Date().toISOString().slice(0, 10);
    const totals = await Promise.all(["views", "profile_views", "website_clicks"].map((m) => http<Series>(`${GRAPH}/${ig}/insights?metric=${m}&period=day&metric_type=total_value&since=${u - 86400}&until=${u}&access_token=${t}`).catch(() => none)));
    const tv = (n: string) => totals.flatMap((d) => d.data).find((d) => d.name === n)?.total_value?.value;
    const me = await http<{ followers_count?: number }>(`${GRAPH}/${ig}?fields=followers_count&access_token=${t}`);
    Object.assign(day(today), { followers: me.followers_count, impressions: tv("views"), profileVisits: tv("profile_views"), websiteClicks: tv("website_clicks") });
    return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  },
  /** Follower demographics (age, gender, country, city) and the hours followers are online. Needs 100+ followers. */
  async fetchAudience(creds) {
    const ig = creds.externalId;
    const t = creds.accessToken;
    type Demo = { data: { total_value?: { breakdowns?: { results?: { dimension_values: string[]; value: number }[] }[] } }[] };
    const demo = async (breakdown: string) => {
      const r = await http<Demo>(`${GRAPH}/${ig}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=${breakdown}&access_token=${t}`).catch(() => ({ data: [] }) as Demo);
      const out: Record<string, number> = {};
      for (const x of r.data[0]?.total_value?.breakdowns?.[0]?.results ?? []) out[x.dimension_values[0]] = x.value;
      return out;
    };
    const [age, gender, countries, cities] = await Promise.all([demo("age"), demo("gender"), demo("country"), demo("city")]);
    const online = await http<{ data: { values?: { value: Record<string, number> }[] }[] }>(`${GRAPH}/${ig}/insights?metric=online_followers&period=lifetime&access_token=${t}`).catch(() => ({ data: [] }));
    const hours = online.data[0]?.values?.at(-1)?.value;
    // Meta reports online hours in Pacific time; shift to Brisbane (UTC+10, PT is UTC-8 or -7) approximately.
    const activeHours = hours ? Array.from({ length: 24 }, (_, h) => hours[String((h - 17 + 24) % 24)] ?? 0) : undefined;
    return { age, gender: { Women: gender.F ?? 0, Men: gender.M ?? 0, Other: gender.U ?? 0 }, countries, cities, activeHours };
  },
};

/* ───────────── Meta: Facebook Pages ───────────── */
export const facebook: PlatformAdapter = {
  id: "facebook",
  name: "Facebook",
  auth: "oauth",
  oauth: { ...instagram.oauth!, scopes: ["pages_show_list", "pages_manage_posts", "pages_read_engagement", "pages_manage_engagement", "read_insights", "business_management"] },
  directFormats: ["post"],
  docsUrl: "https://developers.facebook.com/docs/pages-api/posts",
  async identify(token) {
    const page = choosePage((await http<{ data: Page[] }>(`${GRAPH}/me/accounts?fields=name&access_token=${token}`)).data);
    return { externalId: page.id, handle: page.name };
  },
  async publish(creds, input) {
    if (!this.directFormats.includes(input.format)) return manual("Facebook", input.format);
    try {
      const pageToken = (await http<{ access_token: string }>(`${GRAPH}/${creds.externalId}?fields=access_token&access_token=${creds.accessToken}`)).access_token;
      // The picture is sent with the post, so this works from the owner's computer with no public address.
      const photo = () => {
        const body = new FormData();
        body.set("caption", input.caption);
        if (input.altText) body.set("alt_text_custom", input.altText);
        body.set("access_token", pageToken);
        body.set("source", new Blob([new Uint8Array(input.imageBytes!)], { type: input.imageMime ?? "image/png" }), "sbf.png");
        return http<{ id: string; post_id?: string }>(`${GRAPH}/${creds.externalId}/photos`, { method: "POST", body });
      };
      const words = () => http<{ id: string; post_id?: string }>(`${GRAPH}/${creds.externalId}/feed`, { method: "POST", json: { message: input.caption, access_token: pageToken } });
      const r = await goLive("Facebook", input.imageBytes ? photo : words);
      const postId = r.post_id || r.id;
      return { kind: "published", externalId: postId, url: `https://www.facebook.com/${postId}` };
    } catch (e) {
      return failed(e);
    }
  },
  async fetchMetrics(creds, id) {
    const pageToken = (await http<{ access_token: string }>(`${GRAPH}/${creds.externalId}?fields=access_token&access_token=${creds.accessToken}`)).access_token;
    const p = await http<{ reactions?: { summary?: { total_count?: number } }; comments?: { summary?: { total_count?: number } }; shares?: { count?: number } }>(`${GRAPH}/${id}?fields=reactions.summary(true).limit(0),comments.summary(true).limit(0),shares&access_token=${pageToken}`);
    const seen = await http<{ data: { name: string; values?: { value: number }[] }[] }>(`${GRAPH}/${id}/insights?metric=post_media_view,post_total_media_view_unique&access_token=${pageToken}`).catch(() => ({ data: [] as { name: string; values?: { value: number }[] }[] }));
    const v = (n: string) => seen.data.find((d) => d.name === n)?.values?.[0]?.value;
    return { impressions: v("post_media_view"), reach: v("post_total_media_view_unique"), likes: p.reactions?.summary?.total_count ?? 0, comments: p.comments?.summary?.total_count ?? 0, shares: p.shares?.count ?? 0 };
  },
  /** Page insights (read_insights): daily reach and views, plus today's follower count. */
  async fetchAccountInsights(creds, since) {
    const pageToken = (await http<{ access_token: string }>(`${GRAPH}/${creds.externalId}?fields=access_token&access_token=${creds.accessToken}`)).access_token;
    const s = Math.floor(Math.max(since.getTime(), Date.now() - 89 * 86400_000) / 1000);
    const u = Math.floor(Date.now() / 1000);
    const r = await http<{ data: { name: string; values?: { value: number; end_time: string }[] }[] }>(
      `${GRAPH}/${creds.externalId}/insights?metric=page_total_media_view_unique,page_media_view,page_follows&period=day&since=${s}&until=${u}&access_token=${pageToken}`,
    ).catch(() => ({ data: [] as { name: string; values?: { value: number; end_time: string }[] }[] }));
    const days = new Map<string, AccountDay>();
    for (const m of r.data)
      for (const v of m.values ?? []) {
        const k = v.end_time.slice(0, 10);
        const d = days.get(k) ?? { date: k };
        if (m.name === "page_total_media_view_unique") d.reach = v.value;
        else if (m.name === "page_media_view") d.impressions = v.value;
        else if (m.name === "page_follows") d.followers = v.value;
        days.set(k, d);
      }
    const page = await http<{ followers_count?: number }>(`${GRAPH}/${creds.externalId}?fields=followers_count&access_token=${pageToken}`).catch(() => ({}) as { followers_count?: number });
    const today = new Date().toISOString().slice(0, 10);
    days.set(today, { ...(days.get(today) ?? { date: today }), followers: page.followers_count ?? days.get(today)?.followers });
    return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  },
};

/* ───────────── Threads ───────────── */
export const threads: PlatformAdapter = {
  id: "threads",
  name: "Threads",
  auth: "oauth",
  oauth: {
    authorizeUrl: "https://threads.net/oauth/authorize",
    tokenUrl: "https://graph.threads.net/oauth/access_token",
    scopes: ["threads_basic", "threads_content_publish", "threads_manage_replies", "threads_read_replies", "threads_manage_insights"],
    clientIdEnv: "THREADS_APP_ID",
    clientSecretEnv: "THREADS_APP_SECRET",
  },
  directFormats: ["post"],
  docsUrl: "https://developers.facebook.com/docs/threads/posts",
  async identify(token) {
    const me = await http<{ id: string; username: string }>(`https://graph.threads.net/v1.0/me?fields=id,username&access_token=${token}`);
    return { externalId: me.id, handle: `@${me.username}` };
  },
  async publish(creds, input) {
    if (!this.directFormats.includes(input.format)) return manual("Threads", input.format);
    if (input.imageBytes && !input.imageUrl) return needsImage("Threads", input)!;
    try {
      const base = `https://graph.threads.net/v1.0/${creds.externalId}`;
      const params = new URLSearchParams({ media_type: input.imageUrl ? "IMAGE" : "TEXT", text: input.caption, access_token: creds.accessToken });
      if (input.imageUrl) params.set("image_url", input.imageUrl);
      const c = await http<{ id: string }>(`${base}/threads?${params}`, { method: "POST" });
      const p = await goLive("Threads", () => http<{ id: string }>(`${base}/threads_publish?creation_id=${c.id}&access_token=${creds.accessToken}`, { method: "POST" }));
      // As for Instagram: it's live, so a missing link must not trigger a retry.
      const link = await http<{ permalink?: string }>(`https://graph.threads.net/v1.0/${p.id}?fields=permalink&access_token=${creds.accessToken}`).catch(() => ({ permalink: undefined }));
      return { kind: "published", externalId: p.id, url: link.permalink ?? `https://www.threads.net/@${creds.handle.replace("@", "")}` };
    } catch (e) {
      return failed(e);
    }
  },
};

/* ───────────── LinkedIn (Posts API) ───────────── */
export const linkedin: PlatformAdapter = {
  id: "linkedin",
  name: "LinkedIn",
  auth: "oauth",
  oauth: {
    authorizeUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    scopes: ["openid", "profile", "w_member_social", "w_organization_social", "r_organization_social"],
    clientIdEnv: "LINKEDIN_CLIENT_ID",
    clientSecretEnv: "LINKEDIN_CLIENT_SECRET",
  },
  directFormats: ["post"],
  docsUrl: "https://learn.microsoft.com/linkedin/marketing/community-management/shares/posts-api",
  async identify(token) {
    const me = await http<{ sub: string; name: string }>("https://api.linkedin.com/v2/userinfo", { headers: { Authorization: `Bearer ${token}` } });
    // Set LINKEDIN_ORGANIZATION_URN to post as the SBF company page instead of the member.
    return { externalId: process.env.LINKEDIN_ORGANIZATION_URN || `urn:li:person:${me.sub}`, handle: me.name };
  },
  async publish(creds, input) {
    // This link sends words only, and an approved picture is never left off quietly.
    if (input.imageBytes || !this.directFormats.includes(input.format)) return manual("LinkedIn", input.format);
    try {
      const res = await fetch("https://api.linkedin.com/rest/posts", {
        method: "POST",
        headers: { Authorization: `Bearer ${creds.accessToken}`, "Content-Type": "application/json", "LinkedIn-Version": "202410", "X-Restli-Protocol-Version": "2.0.0" },
        body: JSON.stringify({ author: creds.externalId, commentary: input.caption, visibility: "PUBLIC", distribution: { feedDistribution: "MAIN_FEED" }, lifecycleState: "PUBLISHED" }),
      });
      if (!res.ok) throw Object.assign(new Error(`${res.status}: ${await res.text()}`), { status: res.status });
      const id = res.headers.get("x-restli-id") ?? "";
      return { kind: "published", externalId: id, url: `https://www.linkedin.com/feed/update/${id}` };
    } catch (e) {
      return failed(e);
    }
  },
};

/* ───────────── X (API v2) ───────────── */
export const x: PlatformAdapter = {
  id: "x",
  name: "X",
  auth: "oauth",
  oauth: {
    authorizeUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.x.com/2/oauth2/token",
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    clientIdEnv: "X_CLIENT_ID",
    clientSecretEnv: "X_CLIENT_SECRET",
    tokenAuth: "basic",
    pkce: true,
  },
  directFormats: ["post"],
  docsUrl: "https://docs.x.com/x-api/posts/creation-of-a-post",
  async identify(token) {
    const me = await http<{ data: { id: string; username: string } }>("https://api.x.com/2/users/me", { headers: { Authorization: `Bearer ${token}` } });
    return { externalId: me.data.id, handle: `@${me.data.username}` };
  },
  async publish(creds, input) {
    if (input.imageBytes || !this.directFormats.includes(input.format)) return manual("X", input.format);
    try {
      const r = await http<{ data: { id: string } }>("https://api.x.com/2/tweets", { method: "POST", headers: { Authorization: `Bearer ${creds.accessToken}` }, json: { text: input.caption.slice(0, 280) } });
      return { kind: "published", externalId: r.data.id, url: `https://x.com/${creds.handle.replace("@", "")}/status/${r.data.id}` };
    } catch (e) {
      return failed(e);
    }
  },
};

/* ───────────── Pinterest (API v5) ───────────── */
export const pinterest: PlatformAdapter = {
  id: "pinterest",
  name: "Pinterest",
  auth: "oauth",
  oauth: {
    authorizeUrl: "https://www.pinterest.com/oauth/",
    tokenUrl: "https://api.pinterest.com/v5/oauth/token",
    scopes: ["boards:read", "pins:read", "pins:write", "user_accounts:read"],
    clientIdEnv: "PINTEREST_APP_ID",
    clientSecretEnv: "PINTEREST_APP_SECRET",
    tokenAuth: "basic",
  },
  directFormats: ["pin"],
  docsUrl: "https://developers.pinterest.com/docs/api/v5/pins-create",
  async identify(token) {
    const me = await http<{ username: string; id?: string }>("https://api.pinterest.com/v5/user_account", { headers: { Authorization: `Bearer ${token}` } });
    return { externalId: me.id ?? me.username, handle: me.username };
  },
  async publish(creds, input) {
    const noImg = needsImage("Pinterest", input);
    if (noImg) return noImg;
    const board = process.env.PINTEREST_BOARD_ID;
    if (!board) return { kind: "failed", error: "Set PINTEREST_BOARD_ID to choose the board for SBF pins.", retryable: false };
    try {
      const [title, ...rest] = input.caption.split("\n");
      const r = await http<{ id: string }>("https://api.pinterest.com/v5/pins", {
        method: "POST",
        headers: { Authorization: `Bearer ${creds.accessToken}` },
        json: { board_id: board, title: title.slice(0, 100), description: rest.join("\n").slice(0, 500), alt_text: input.altText?.slice(0, 500), media_source: { source_type: "image_url", url: input.imageUrl } },
      });
      return { kind: "published", externalId: r.id, url: `https://www.pinterest.com/pin/${r.id}` };
    } catch (e) {
      return failed(e);
    }
  },
};

/* ───────────── Bluesky (AT Protocol, app password) ───────────── */
export const bluesky: PlatformAdapter = {
  id: "bluesky",
  name: "Bluesky",
  auth: "app_password",
  directFormats: ["post"],
  docsUrl: "https://docs.bsky.app/docs/advanced-guides/posts",
  async connect({ handle, secret }) {
    const s = await http<{ accessJwt: string; refreshJwt: string; did: string; handle: string }>("https://bsky.social/xrpc/com.atproto.server.createSession", {
      method: "POST",
      json: { identifier: handle, password: secret },
    });
    // We store the app password (encrypted) as the refresh secret so sessions can be renewed.
    return { accessToken: s.accessJwt, refreshToken: secret, externalId: s.did, handle: `@${s.handle}` };
  },
  async publish(creds, input) {
    try {
      const s = await http<{ accessJwt: string; did: string }>("https://bsky.social/xrpc/com.atproto.server.createSession", {
        method: "POST",
        json: { identifier: creds.handle.replace("@", ""), password: creds.refreshToken },
      });
      const auth = { Authorization: `Bearer ${s.accessJwt}` };
      let embed: unknown;
      if (input.imageBytes) {
        const blob = await fetch("https://bsky.social/xrpc/com.atproto.repo.uploadBlob", { method: "POST", headers: { ...auth, "Content-Type": "image/png" }, body: new Uint8Array(input.imageBytes) });
        const b = (await blob.json()) as { blob: unknown };
        embed = { $type: "app.bsky.embed.images", images: [{ alt: input.altText ?? "", image: b.blob }] };
      }
      const r = await http<{ uri: string }>("https://bsky.social/xrpc/com.atproto.repo.createRecord", {
        method: "POST",
        headers: auth,
        json: { repo: s.did, collection: "app.bsky.feed.post", record: { $type: "app.bsky.feed.post", text: input.caption.slice(0, 300), createdAt: new Date().toISOString(), ...(embed ? { embed } : {}) } },
      });
      const rkey = r.uri.split("/").pop();
      return { kind: "published", externalId: r.uri, url: `https://bsky.app/profile/${s.did}/post/${rkey}` };
    } catch (e) {
      return failed(e);
    }
  },
};

/* ───────────── TikTok & YouTube: video-first, manual unless a video is attached ───────────── */
function manual(network: string, format: string): PublishResult {
  return {
    kind: "manual",
    instructions: `${network} doesn't allow direct API publishing for this ${format} from the studio yet. Save the picture or your own video, open ${network}, paste the approved caption, post it, then paste the link back here and press "Confirm published". For a carousel, add every slide yourself.`,
  };
}

export const tiktok: PlatformAdapter = {
  id: "tiktok",
  name: "TikTok",
  auth: "oauth",
  oauth: {
    authorizeUrl: "https://www.tiktok.com/v2/auth/authorize/",
    tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
    scopes: ["user.info.basic", "video.publish", "video.upload"],
    clientIdEnv: "TIKTOK_CLIENT_KEY",
    clientSecretEnv: "TIKTOK_CLIENT_SECRET",
    pkce: true,
  },
  directFormats: [],
  docsUrl: "https://developers.tiktok.com/doc/content-posting-api-get-started",
  async publish(_c, input) {
    return manual("TikTok", input.format);
  },
};

export const youtube: PlatformAdapter = {
  id: "youtube",
  name: "YouTube",
  auth: "oauth",
  oauth: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"],
    clientIdEnv: "GOOGLE_CLIENT_ID",
    clientSecretEnv: "GOOGLE_CLIENT_SECRET",
    extraAuthParams: { access_type: "offline", prompt: "consent" },
  },
  directFormats: [],
  docsUrl: "https://developers.google.com/youtube/v3/guides/uploading_a_video",
  async publish(_c, input) {
    return manual("YouTube", input.format);
  },
};

/* ───────────── Sandbox: end-to-end testing without touching real accounts ───────────── */
export const sandbox: PlatformAdapter = {
  id: "sandbox",
  name: "Sandbox (test)",
  auth: "sandbox",
  directFormats: ["post", "carousel", "reel", "story", "video", "pin", "short", "sunday-note", "discussion-prompt"],
  docsUrl: "",
  async publish(_creds: AccountCredentials, input) {
    if (process.env.SANDBOX_FAIL_NEXT === "1") return { kind: "failed", error: "Simulated sandbox failure", retryable: true };
    const id = `sbx_${crypto.createHash("sha1").update(input.idempotencyKey).digest("hex").slice(0, 12)}`;
    return { kind: "published", externalId: id, url: `https://sandbox.local/posts/${id}` };
  },
  async fetchMetrics() {
    // Sandbox metrics are flagged isSandbox and excluded from real analytics.
    const r = () => Math.floor(Math.random() * 100);
    return { impressions: r() * 20, reach: r() * 15, likes: r(), comments: Math.floor(r() / 8), shares: Math.floor(r() / 5), saves: Math.floor(r() / 4) };
  },
  /** Sandbox account results: labelled test data only, never shown as real. */
  async fetchAccountInsights(_c, since) {
    const out: AccountDay[] = [];
    // Follower count depends only on the date, so repeated syncs over different windows agree.
    for (let t = since.getTime(); t <= Date.now(); t += 86400_000) {
      const gained = 8 + Math.floor(Math.random() * 30);
      const lost = Math.floor(Math.random() * 9);
      const followers = 2400 + Math.round((t - Date.UTC(2026, 0, 1)) / 86400_000) * 20;
      const reach = 900 + Math.floor(Math.random() * 1600);
      out.push({ date: new Date(t).toISOString().slice(0, 10), followers, newFollowers: gained, unfollows: lost, reach, impressions: Math.round(reach * (1.4 + Math.random())), profileVisits: 40 + Math.floor(Math.random() * 90), websiteClicks: 5 + Math.floor(Math.random() * 25) });
    }
    return out;
  },
  async fetchAudience() {
    return {
      age: { "18-24": 9, "25-34": 31, "35-44": 34, "45-54": 18, "55-64": 6, "65+": 2 },
      gender: { Women: 91, Men: 7, Other: 2 },
      countries: { Australia: 71, "United Kingdom": 9, "New Zealand": 7, "United States": 6, Canada: 2 },
      cities: { Brisbane: 24, Sydney: 18, Melbourne: 15, "Gold Coast": 6, Perth: 4 },
      activeHours: [3, 2, 1, 1, 1, 2, 6, 11, 12, 10, 9, 11, 14, 12, 10, 9, 11, 13, 16, 19, 21, 18, 12, 6],
    };
  },
};
