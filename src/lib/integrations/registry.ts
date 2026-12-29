import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { accounts, oauthStates } from "@/db/schema";
import { decrypt, encrypt, randomToken } from "../crypto";
import { notify } from "../system";
import type { AccountCredentials, PlatformAdapter } from "./types";
import * as A from "./adapters";

/** Register new networks here. */
export const ADAPTERS: Record<string, PlatformAdapter> = {
  instagram: A.instagram,
  facebook: A.facebook,
  tiktok: A.tiktok,
  linkedin: A.linkedin,
  pinterest: A.pinterest,
  youtube: A.youtube,
  threads: A.threads,
  x: A.x,
  bluesky: A.bluesky,
  sandbox: A.sandbox,
};

/** Platforms that only produce content for the owner (no network integration). */
export const NON_NETWORK = ["newsletter", "community"];

export function adapterFor(platform: string): PlatformAdapter | undefined {
  return ADAPTERS[platform];
}

export function oauthReady(a: PlatformAdapter): boolean {
  return a.auth !== "oauth" || Boolean(a.oauth && process.env[a.oauth.clientIdEnv] && process.env[a.oauth.clientSecretEnv]);
}

const baseUrl = () => process.env.APP_URL ?? "http://localhost:3000";
/** App ID and secret, the way each network wants them. */
function tokenRequest(a: PlatformAdapter, fields: Record<string, string>): RequestInit {
  const o = a.oauth!;
  const id = process.env[o.clientIdEnv] ?? "";
  const secret = process.env[o.clientSecretEnv] ?? "";
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
  if (o.tokenAuth === "basic") {
    headers.Authorization = `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
    if (a.id === "x") fields.client_id = id;
    if (a.id === "pinterest" && fields.grant_type === "authorization_code") fields.continuous_refresh = "true";
  } else {
    fields.client_id = id;
    fields.client_secret = secret;
    if (a.id === "tiktok") fields.client_key = id;
  }
  return { method: "POST", headers, body: new URLSearchParams(fields) };
}

type Token = { access_token?: string; refresh_token?: string; expires_in?: number };
const isMeta = (platform: string) => platform === "instagram" || platform === "facebook";
/** Meta and Threads sign-ins last an hour or two until they're swapped for a 60-day one. The same call renews it. */
const swaps = (platform: string) => isMeta(platform) || platform === "threads";
async function sixtyDays(platform: string, token: string, renew = false): Promise<Token & { access_token: string }> {
  const a = ADAPTERS[platform];
  const url = isMeta(platform)
    ? `${a.oauth!.tokenUrl}?${new URLSearchParams({ grant_type: "fb_exchange_token", client_id: process.env[a.oauth!.clientIdEnv] ?? "", client_secret: process.env[a.oauth!.clientSecretEnv] ?? "", fb_exchange_token: token })}`
    : renew
      ? `https://graph.threads.net/refresh_access_token?${new URLSearchParams({ grant_type: "th_refresh_token", access_token: token })}`
      : `https://graph.threads.net/access_token?${new URLSearchParams({ grant_type: "th_exchange_token", client_secret: process.env[a.oauth!.clientSecretEnv] ?? "", access_token: token })}`;
  const res = await fetch(url);
  const t = (await res.json().catch(() => ({}))) as Token;
  if (!res.ok || !t.access_token) throw new Error(`${a.name} wouldn't give the studio a 60-day sign-in. Try connecting again.`);
  return { ...t, access_token: t.access_token };
}

const redirectUri = (platform: string) => `${baseUrl()}/api/oauth/${platform}/callback`;

export async function beginOAuth(db: Db, platform: string): Promise<string> {
  const a = ADAPTERS[platform];
  if (!a?.oauth) throw new Error(`${platform} does not use OAuth.`);
  if (!oauthReady(a)) throw new Error(`Add ${a.oauth.clientIdEnv} and ${a.oauth.clientSecretEnv} to the environment first.`);
  const state = randomToken(24);
  const verifier = a.oauth.pkce ? randomToken(48) : null;
  await db.insert(oauthStates).values({ state, platform, codeVerifier: verifier });
  const params = new URLSearchParams({
    client_id: process.env[a.oauth.clientIdEnv]!,
    redirect_uri: redirectUri(platform),
    response_type: "code",
    scope: a.oauth.scopes.join(platform === "tiktok" ? "," : " "),
    state,
    ...(a.oauth.extraAuthParams ?? {}),
  });
  if (isMeta(platform)) {
    if (process.env.META_AD_ACCOUNT_ID) params.set("scope", `${params.get("scope")} ads_read`);
    // Facebook Login for Business keeps the permissions in a saved configuration, sent in place of the list.
    if (process.env.META_LOGIN_CONFIG_ID) {
      params.delete("scope");
      params.set("config_id", process.env.META_LOGIN_CONFIG_ID);
      params.set("override_default_response_type", "true");
    }
  }
  if (platform === "tiktok") {
    params.set("client_key", params.get("client_id")!);
    params.delete("client_id");
  }
  if (verifier) {
    params.set("code_challenge", crypto.createHash("sha256").update(verifier).digest("base64url"));
    params.set("code_challenge_method", "S256");
  }
  return `${a.oauth.authorizeUrl}?${params}`;
}

/**
 * Only SBF's own accounts (owner's rule, 29 Dec 2026): a personal account is refused before anything is saved.
 * If SBF ever uses a name this can't recognise, list the exact handle in SBF_ACCOUNTS, separated by commas.
 */
export function assertSbfAccount(platform: string, handle: string) {
  // A LinkedIn company page is chosen by its own ID; the sign-in name is always a person's.
  if (platform === "linkedin" && process.env.LINKEDIN_ORGANIZATION_URN) return;
  const plain = (s: string) => s.toLowerCase().replace(/^@/, "").replace(/\.bsky\.social$/, "").trim();
  const allowed = (process.env.SBF_ACCOUNTS ?? "").split(",").map(plain).filter(Boolean);
  if (allowed.includes(plain(handle)) || /simply[\s._-]*being[\s._-]*female|(^|[^a-z])sbf([^a-z]|$)/.test(plain(handle))) return;
  const name = ADAPTERS[platform]?.name ?? platform;
  throw new Error(`That ${name} sign-in is for ${handle}, which isn't a Simply Being Female account, so nothing was connected. Sign out of it in ${name}, sign in to the SBF account and try again.`);
}

export async function completeOAuth(db: Db, platform: string, code: string, state: string) {
  const row = await db.query.oauthStates.findFirst({ where: eq(oauthStates.state, state) });
  if (!row || row.platform !== platform || Date.now() - row.createdAt.getTime() > 15 * 60_000) throw new Error("OAuth state is invalid or expired. Please try connecting again.");
  await db.delete(oauthStates).where(eq(oauthStates.state, state));
  const a = ADAPTERS[platform];
  const o = a.oauth!;
  const fields: Record<string, string> = { grant_type: "authorization_code", code, redirect_uri: redirectUri(platform) };
  if (row.codeVerifier) fields.code_verifier = row.codeVerifier;
  const res = await fetch(o.tokenUrl, tokenRequest(a, fields));
  let tok = (await res.json()) as Token & { error?: unknown };
  if (!res.ok || !tok.access_token) throw new Error(`Token exchange failed: ${JSON.stringify(tok).slice(0, 300)}`);
  if (swaps(platform)) tok = await sixtyDays(platform, tok.access_token);
  const token = tok.access_token!;
  const who = a.identify ? await a.identify(token) : { externalId: "", handle: platform };
  if (a.identify) assertSbfAccount(platform, who.handle);
  await upsertAccount(db, platform, {
    accessToken: token,
    refreshToken: tok.refresh_token ?? null,
    externalId: who.externalId,
    handle: who.handle,
  }, tok.expires_in ? new Date(Date.now() + tok.expires_in * 1000) : null, o.scopes.join(" "));
}

export async function upsertAccount(db: Db, platform: string, c: AccountCredentials, expiresAt: Date | null, scopes?: string, mode: "live" | "sandbox" = "live") {
  const existing = await db.query.accounts.findFirst({ where: eq(accounts.platform, platform) });
  const values = {
    platform,
    handle: c.handle,
    status: "connected",
    mode,
    encryptedAccessToken: encrypt(c.accessToken),
    encryptedRefreshToken: c.refreshToken ? encrypt(c.refreshToken) : null,
    tokenExpiresAt: expiresAt,
    scopes,
    externalId: c.externalId ?? null,
    lastError: null,
    connectedAt: new Date(),
  };
  if (existing) await db.update(accounts).set(values).where(eq(accounts.id, existing.id));
  else await db.insert(accounts).values(values);
}

export function credentialsFor(acc: typeof accounts.$inferSelect): AccountCredentials {
  if (!acc.encryptedAccessToken) throw new Error(`${acc.platform} account has no stored token.`);
  return {
    accessToken: decrypt(acc.encryptedAccessToken),
    refreshToken: acc.encryptedRefreshToken ? decrypt(acc.encryptedRefreshToken) : null,
    externalId: acc.externalId,
    handle: acc.handle,
  };
}

const RENEW_BEFORE_MS = 14 * 86400_000;

/** Meta and Threads: renew the 60-day sign-in in its last fortnight, and tell the owner in good time if it can't be. */
async function renewSixtyDays(db: Db, acc: typeof accounts.$inferSelect) {
  const left = acc.tokenExpiresAt!.getTime() - Date.now();
  if (left > RENEW_BEFORE_MS) return;
  const name = ADAPTERS[acc.platform].name;
  if (left > 0) {
    try {
      const t = await sixtyDays(acc.platform, credentialsFor(acc).accessToken, true);
      const until = t.expires_in ? new Date(Date.now() + t.expires_in * 1000) : null;
      if (!until || until.getTime() - Date.now() > RENEW_BEFORE_MS) {
        await db.update(accounts).set({ encryptedAccessToken: encrypt(t.access_token), tokenExpiresAt: until, status: "connected", lastError: null }).where(eq(accounts.id, acc.id));
        return;
      }
    } catch {
      // Fall through: she still has days left to reconnect.
    }
  }
  const say = left > 0 ? `Press Reconnect beside ${name} before ${acc.tokenExpiresAt!.toLocaleDateString("en-AU", { day: "numeric", month: "long", timeZone: "Australia/Brisbane" })}, or posts will stop going out.` : `The ${name} sign-in has run out. Press Reconnect in Integrations.`;
  await db.update(accounts).set({ status: left > 0 ? "connected" : "expired", lastError: say }).where(eq(accounts.id, acc.id));
  if (acc.lastError !== say) await notify(db, "publish_failed", `Reconnect ${name}`, say, "/integrations");
}

/** Refresh OAuth tokens that expire within 24h. */
export async function refreshExpiringTokens(db: Db) {
  const rows = await db.select().from(accounts);
  for (const acc of rows) {
    const a = ADAPTERS[acc.platform];
    if (a?.oauth && acc.mode === "live" && acc.status === "connected" && swaps(acc.platform) && acc.tokenExpiresAt && acc.encryptedAccessToken) {
      await renewSixtyDays(db, acc);
      continue;
    }
    if (!a?.oauth || acc.mode !== "live" || acc.status === "disconnected" || !acc.tokenExpiresAt || !acc.encryptedRefreshToken) continue;
    if (acc.tokenExpiresAt.getTime() - Date.now() > 86400_000) continue;
    try {
      const res = await fetch(a.oauth.tokenUrl, tokenRequest(a, { grant_type: "refresh_token", refresh_token: decrypt(acc.encryptedRefreshToken) }));
      const tok = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
      if (!tok.access_token) throw new Error(JSON.stringify(tok).slice(0, 200));
      await db
        .update(accounts)
        .set({
          encryptedAccessToken: encrypt(tok.access_token),
          ...(tok.refresh_token ? { encryptedRefreshToken: encrypt(tok.refresh_token) } : {}),
          tokenExpiresAt: tok.expires_in ? new Date(Date.now() + tok.expires_in * 1000) : null,
          status: "connected",
          lastError: null,
        })
        .where(eq(accounts.id, acc.id));
    } catch (e) {
      await db.update(accounts).set({ status: "expired", lastError: e instanceof Error ? e.message : String(e) }).where(eq(accounts.id, acc.id));
    }
  }
}
