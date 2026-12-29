import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accounts, designs, notifications, posts } from "@/db/schema";
import type { Db } from "@/db/client";
import { designJpeg } from "@/lib/design/png";
import { choosePage, facebook, instagram, linkedin, META_VERSION } from "@/lib/integrations/adapters";
import { beginOAuth, completeOAuth, credentialsFor, refreshExpiringTokens, upsertAccount } from "@/lib/integrations/registry";
import type { PublishInput } from "@/lib/integrations/types";
import { catchUp } from "@/lib/jobs";
import { publishDue } from "@/lib/publishing";
import { testDb } from "./helpers";

let db: Db;
beforeEach(async () => {
  ({ db } = await testDb());
  vi.stubEnv("ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
  for (const k of ["META_APP_ID", "META_APP_SECRET", "PINTEREST_APP_ID", "PINTEREST_APP_SECRET"]) vi.stubEnv(k, k.toLowerCase());
  for (const k of ["META_PAGE_ID", "META_LOGIN_CONFIG_ID", "META_AD_ACCOUNT_ID"]) vi.stubEnv(k, "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const creds = { accessToken: "t", handle: "@sbf", externalId: "1" };
const input = (o: Partial<PublishInput> = {}): PublishInput => ({ postId: "p", caption: "Hi.", altText: "a", imageUrl: "https://x.test/a.jpg", imageBytes: Buffer.from("img"), format: "post", idempotencyKey: "k", ...o });
const DAY = 86400_000;

describe("going live", () => {
  it("swaps Meta's short sign-in for a 60-day one, and asks only for what the app has", async () => {
    const link = new URL(await beginOAuth(db, "facebook"));
    expect(link.pathname).toContain(META_VERSION);
    expect(link.searchParams.get("scope")).not.toContain("ads_read");
    vi.stubGlobal("fetch", async (u: string) => (u.includes("fb_exchange_token") ? json({ access_token: "long", expires_in: 5184000 }) : u.includes("/me/accounts") ? json({ data: [{ id: "9", name: "Simply Being Female" }] }) : json({ access_token: "short", expires_in: 3600 })));
    await completeOAuth(db, "facebook", "code", link.searchParams.get("state")!);
    const [acc] = await db.select().from(accounts);
    expect(credentialsFor(acc)).toMatchObject({ accessToken: "long", externalId: "9", handle: "Simply Being Female" });
    expect(acc.tokenExpiresAt!.getTime()).toBeGreaterThan(Date.now() + 59 * DAY);
  });

  it("renews in the last fortnight, and warns once when it can't", async () => {
    await upsertAccount(db, "instagram", { ...creds }, new Date(Date.now() + 5 * DAY));
    vi.stubGlobal("fetch", async () => json({ error: "no" }, 400));
    await refreshExpiringTokens(db);
    await refreshExpiringTokens(db);
    expect((await db.select().from(notifications)).filter((n) => n.title.startsWith("Reconnect"))).toHaveLength(1);
    vi.stubGlobal("fetch", async () => json({ access_token: "fresh", expires_in: 5184000 }));
    await refreshExpiringTokens(db);
    const [acc] = await db.select().from(accounts);
    expect(credentialsFor(acc).accessToken).toBe("fresh");
    expect(acc.lastError).toBeNull();
  });

  it("marks a sign-in that has run out", async () => {
    await upsertAccount(db, "facebook", { ...creds }, new Date(Date.now() - DAY));
    await refreshExpiringTokens(db);
    expect((await db.select().from(accounts))[0].status).toBe("expired");
  });

  it("gives Pinterest its app secret as a header", async () => {
    const link = new URL(await beginOAuth(db, "pinterest"));
    const sent: RequestInit[] = [];
    vi.stubGlobal("fetch", async (u: string, i?: RequestInit) => {
      if (i) sent.push(i);
      return u.includes("user_account") ? json({ username: "sbf" }) : json({ access_token: "a", refresh_token: "r", expires_in: 3600 });
    });
    await completeOAuth(db, "pinterest", "code", link.searchParams.get("state")!);
    expect(new Headers(sent[0].headers).get("Authorization")).toMatch(/^Basic /);
    expect(String(sent[0].body)).not.toContain("client_secret");
  });

  it("saves nothing when the sign-in is a personal account", async () => {
    vi.stubEnv("SBF_ACCOUNTS", "");
    const link = new URL(await beginOAuth(db, "instagram"));
    vi.stubGlobal("fetch", async (u: string) =>
      u.includes("/me/accounts") ? json({ data: [{ id: "9", name: "Simply Being Female", instagram_business_account: { id: "ig" } }] }) : u.includes("fields=username") ? json({ username: "jane.citizen" }) : json({ access_token: "t", expires_in: 5184000 }),
    );
    await expect(completeOAuth(db, "instagram", "code", link.searchParams.get("state")!)).rejects.toThrow(/@jane.citizen/);
    expect(await db.select().from(accounts)).toHaveLength(0);
  });

  it("never guesses which Page is SBF's", () => {
    const a = { id: "1", name: "Bake sale" };
    const b = { id: "2", name: "Simply Being Female" };
    const c = { id: "3", name: "Netball" };
    expect(choosePage([a]).id).toBe("1");
    expect(choosePage([a, b]).id).toBe("2");
    expect(() => choosePage([a, c])).toThrow(/Page ID/);
    vi.stubEnv("META_PAGE_ID", "3");
    expect(choosePage([a, b, c]).id).toBe("3");
  });

  it("sends Facebook the picture itself, so no public address is needed", async () => {
    let body: FormData | undefined;
    vi.stubGlobal("fetch", async (_u: string, i?: RequestInit) => {
      if (i?.method === "POST") {
        body = i.body as FormData;
        return json({ id: "5", post_id: "1_5" });
      }
      return json({ access_token: "page" });
    });
    const r = await facebook.publish(creds, input({ imageUrl: null }));
    expect(r).toMatchObject({ kind: "published", externalId: "1_5" });
    expect(body?.get("source")).toBeInstanceOf(Blob);
    expect(body?.get("alt_text_custom")).toBe("a");
  });

  it("hands Instagram back to her when it can't collect the picture, or the post is a carousel", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("should not be called");
    });
    expect((await instagram.publish(creds, input({ imageUrl: null }))).kind).toBe("manual");
    expect((await instagram.publish(creds, input({ format: "carousel" }))).kind).toBe("manual");
    expect((await linkedin.publish(creds, input())).kind).toBe("manual");
  });

  it("waits for Instagram, and never sends twice when the answer is lost", async () => {
    let checks = 0;
    let lost = false;
    vi.stubGlobal("fetch", async (u: string) => {
      if (u.includes("status_code")) return json({ status_code: ++checks < 2 ? "IN_PROGRESS" : "FINISHED" });
      if (u.includes("media_publish") && lost) throw new TypeError("fetch failed");
      return json({ id: "7", permalink: "https://www.instagram.com/p/x/" });
    });
    expect((await instagram.publish(creds, input())).kind).toBe("published");
    expect(checks).toBe(2);
    lost = true;
    expect(await instagram.publish(creds, input())).toMatchObject({ kind: "failed", retryable: false });
    vi.stubGlobal("fetch", async () => {
      throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
    });
    expect(await instagram.publish(creds, input())).toMatchObject({ kind: "failed", retryable: true });
  });

  it("still collects results for an account under 100 followers", async () => {
    vi.stubGlobal("fetch", async (u: string) => (u.includes("follower_count") ? json({ error: "too few" }, 400) : u.includes("fields=followers_count") ? json({ followers_count: 12 }) : u.includes("metric=reach") ? json({ data: [{ name: "reach", values: [{ value: 40, end_time: "2026-12-20T08:00:00+0000" }] }] }) : json({ data: [] })));
    const days = await instagram.fetchAccountInsights!(creds, new Date(Date.now() - 7 * DAY));
    expect(days.find((d) => d.date === "2026-12-20")?.reach).toBe(40);
    expect(days.at(-1)?.followers).toBe(12);
  });

  it("makes a real JPEG for Instagram", async () => {
    const params = { headline: "You're not too much.", palette: "signal" } as unknown as typeof designs.$inferInsert.params;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="125"><rect width="100" height="125" fill="#BC0007"/></svg>';
    const [d] = await db.insert(designs).values({ format: "ig_portrait", width: 1080, height: 1350, params, svg, status: "approved" }).returning();
    const meta = await sharp(await designJpeg(db, d.id)).metadata();
    expect(meta).toMatchObject({ format: "jpeg", width: 1080, height: 1350 });
  });

  it("runs the morning summary once when the studio opens late", async () => {
    await db.insert(posts).values({ platform: "instagram", format: "post", category: "friendship", hook: "Hi", caption: "Hi.", callToAction: "Tell us", status: "awaiting_content" });
    const today = (h: number) => new Date(`${new Date(Date.now() + 10 * 3600_000).toISOString().slice(0, 10)}T${String(h).padStart(2, "0")}:00:00+10:00`);
    const summaries = async () => (await db.select().from(notifications)).filter((n) => n.title === "Your morning summary").length;
    await catchUp(db, today(7), true);
    expect(await summaries()).toBe(0);
    await catchUp(db, today(11), true);
    await catchUp(db, today(12), true);
    expect(await summaries()).toBe(1);
  });

  it("holds a post that missed its time because the computer was off", async () => {
    const [p] = await db.insert(posts).values({ platform: "instagram", format: "post", category: "friendship", hook: "New Year's Eve", caption: "Hi.", callToAction: "Tell us", status: "scheduled", scheduledAt: new Date(Date.now() - 20 * 3600_000) }).returning();
    await publishDue(db);
    expect((await db.query.posts.findFirst({ where: eq(posts.id, p.id) }))?.status).toBe("approved_for_publishing");
    expect((await db.select().from(notifications)).some((n) => n.title.startsWith("Missed its time"))).toBe(true);
  });
});
