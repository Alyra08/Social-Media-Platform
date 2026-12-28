import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { partway } from "@/components/motion";
import { assets, posts } from "@/db/schema";
import { addConcept, addOwnWord, addPerson, dropOwnWord, bringInLibrary, changeConcept, conceptGuidance, draftFromConcept, dropGuest, dropPerson, getConcepts, getPeople, moveGuest, saveGuest, waitingInLibrary } from "@/lib/concept-store";
import { feedNext, LEADS_MAX, mainColours, nearestBrand } from "@/lib/concepts";
import { ADAPTERS } from "@/lib/integrations/registry";
import { MEN } from "@/lib/men";
import { inviteMessage } from "@/lib/podcast";
import { checkBrandCopy } from "@/lib/brand/check";
import { startEpisode } from "@/lib/design/sets";
import { humanNotes } from "@/lib/human";
import { plugPlan } from "@/lib/plug-plan";
import { learnedGuidance } from "@/lib/learning";
import { getSetting } from "@/lib/system";
import { weeksOf, yearMoment } from "@/lib/year-moment";
import { testDb } from "./helpers";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbf-concepts-"));
const before = process.env.UPLOAD_DIR;
beforeAll(() => void (process.env.UPLOAD_DIR = path.join(dir, "uploads")));
afterAll(() => {
  if (before === undefined) delete process.env.UPLOAD_DIR;
  else process.env.UPLOAD_DIR = before;
  fs.rmSync(dir, { recursive: true, force: true });
});
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

describe("the Brand Concept Centre", () => {
  it("keeps a picture, a link or a thought, and refuses nothing at all, bad links and odd files", async () => {
    const { db } = await testDb();
    await addConcept(db, { file: new File([png], "Soft light.png", { type: "image/png" }), likes: ["Colour", "Nonsense"], colours: ["#fac6d4", "red"] });
    await addConcept(db, { link: "www.example.com/a", why: "The way it moves" });
    await addConcept(db, { why: "Write it on a napkin" });
    const all = await getConcepts(db);
    expect(all.map((c) => c.name).sort()).toEqual(["Soft light", "Write it on a napkin", "example.com"]);
    expect(all.find((c) => c.name === "Soft light")).toMatchObject({ likes: ["Colour"], colours: ["#fac6d4"], mime: "image/png" });
    await expect(addConcept(db, {})).rejects.toThrow("first");
    await expect(addConcept(db, { link: "javascript:alert(1)" })).rejects.toThrow("link");
    await expect(addConcept(db, { file: new File(["x"], "a.svg", { type: "image/svg+xml" }) })).rejects.toThrow("file type");
  });

  it("removes without deleting, and never touches the brand brief", async () => {
    const { db } = await testDb();
    const c = await addConcept(db, { why: "Keep me" });
    await changeConcept(db, c.id, { hidden: true });
    expect(await getConcepts(db)).toEqual([]);
    await changeConcept(db, c.id, { hidden: false });
    expect(await getConcepts(db)).toHaveLength(1);
    const [logo] = await db.insert(assets).values({ kind: "logo", name: "Logo" }).returning();
    await expect(changeConcept(db, logo.id, { name: "Changed" })).rejects.toThrow("isn't here");
    await expect(changeConcept(db, "nope", { name: "x" })).rejects.toThrow("isn't here");
  });

  it("gives Ava only the lead references, for voice and look and nothing else", async () => {
    const { db } = await testDb();
    const a = await addConcept(db, { name: "Warm glow", why: "Calm before anything moves", likes: ["Movement"] });
    await addConcept(db, { name: "Not a lead", why: "Maybe" });
    expect(await conceptGuidance(db)).not.toContain("References");
    await changeConcept(db, a.id, { lead: true });
    const g = await learnedGuidance(db, ["visual"]);
    expect(g).toContain("Warm glow (movement): Calm before anything moves");
    expect(g).toContain("never the wording");
    expect(g).not.toContain("Not a lead");
    expect(await learnedGuidance(db, ["community"])).toBe("");
    for (let i = 1; i < LEADS_MAX; i++) await changeConcept(db, (await addConcept(db, { why: `n${i}` })).id, { lead: true });
    await expect(changeConcept(db, (await addConcept(db, { why: "one more" })).id, { lead: true })).rejects.toThrow("at most");
  });

  it("brings in earlier references once, and leaves change requests and originals alone", async () => {
    const { db } = await testDb();
    const root = path.join(dir, "library");
    for (const [d, f] of [["2 Design inspiration", "03 Confetti 01.png"], ["5 Change requests", "001.png"], ["1 Strategy", "notes.md"]]) {
      fs.mkdirSync(path.join(root, d), { recursive: true });
      fs.writeFileSync(path.join(root, d, f), png);
    }
    expect(await waitingInLibrary(db, root)).toBe(2);
    expect(await bringInLibrary(db, root)).toBe(2);
    expect(await bringInLibrary(db, root)).toBe(0);
    expect((await getConcepts(db)).map((c) => c.name)).toEqual(["A 2027 planner that comes alive", "Confetti, 1"]);
    expect(fs.existsSync(path.join(root, "2 Design inspiration", "03 Confetti 01.png"))).toBe(true);
    // Removing one doesn't bring it back next time.
    await changeConcept(db, (await getConcepts(db))[1].id, { hidden: true });
    expect(await bringInLibrary(db, root)).toBe(0);
    expect(await db.select().from(assets).where(eq(assets.kind, "concept"))).toHaveLength(2);
  });

  it("finds a picture's colours and names the nearest of hers", () => {
    const px = [...Array(6).fill([250, 198, 212, 255]), ...Array(3).fill([188, 0, 7, 255]), [251, 199, 213, 255], [0, 0, 0, 0]].flat();
    expect(mainColours(px)).toEqual(["#fac6d4", "#bc0007"]);
    expect(nearestBrand("#fac6d4")).toBe("Poster Pink");
    expect(nearestBrand("#1133cc")).toBeNull();
    expect(nearestBrand("#f4f4f4")).toBe("Neutral");
  });
});

describe("posts for her feed", () => {
  it("asks before it shares, and credits in the caption", async () => {
    const { db } = await testDb();
    const actor = { id: null, email: "test@example.com" };
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    const c = await addConcept(db, { file: new File([png], "Kind words.png", { type: "image/png" }), feed: { way: "ask", by: "@maker", yes: "2026-12-28" } });
    // A yes can't arrive with the upload. It has to be recorded afterwards.
    expect(c.feed).toEqual({ way: "ask", by: "@maker" });
    expect(feedNext(c.feed!)).toBe("Ask first");
    await expect(draftFromConcept(db, actor, c.id)).rejects.toThrow("needs a yes");
    await changeConcept(db, c.id, { feed: { ...c.feed!, yes: "2026-12-28T00:00:00.000Z" } });
    const post = await draftFromConcept(db, actor, c.id);
    const row = await db.query.posts.findFirst({ where: eq(posts.id, post) });
    expect(row?.caption).toContain("By @maker, shared with permission");
    expect(row?.status).toBe("saved");
    expect((await getConcepts(db))[0].feed?.post).toBe(post);
    await changeConcept(db, c.id, { feed: { way: "repost" } });
    await expect(draftFromConcept(db, actor, c.id)).rejects.toThrow("needs a yes");
    await changeConcept(db, c.id, { feed: null });
    expect((await getConcepts(db))[0].feed).toBeUndefined();
  });
});

describe("good men and the podcast", () => {
  it("keeps her own additions apart from the brand list", async () => {
    const { db } = await testDb();
    await addPerson(db, { name: "My dad", brings: "He listens" }, "goodMen");
    expect((await getPeople(db, "goodMen")).map((p) => p.name)).toEqual(["My dad"]);
    expect((await getPeople(db)).some((p) => p.name === "My dad")).toBe(false);
    expect(new Set(MEN.map((m) => m.id)).size).toBe(MEN.length);
    for (const m of MEN) expect(m.source).toMatch(/^https:/);
  });
  it("moves a guest along, and only to a real step", async () => {
    const { db } = await testDb();
    await saveGuest(db, { name: "Ana Silva", why: "How she started again" });
    const [g] = await getSetting(db, "podcastGuests");
    await moveGuest(db, g.id, "She said yes");
    await expect(moveGuest(db, g.id, "Famous")).rejects.toThrow("steps");
    expect((await getSetting(db, "podcastGuests"))[0].stage).toBe("She said yes");
    expect(inviteMessage("Ana Silva")).toContain("Hi Ana,");
    await dropGuest(db, g.id);
    expect(await getSetting(db, "podcastGuests")).toEqual([]);
  });
});

describe("the plug-in plan", () => {
  it("covers the four she asked for, and tells no one to skip a step", () => {
    const all = plugPlan().flatMap((s) => s.items);
    expect(all.filter((p) => p.asked).map((p) => p.key).sort()).toEqual(["canva", "facebook", "instagram", "tiktok"]);
    for (const p of all) {
      expect(p.steps.length).toBeGreaterThan(1);
      expect(p.start.href).toMatch(/^https:/);
      if (p.adapter) expect(ADAPTERS[p.adapter]).toBeTruthy();
    }
    expect(plugPlan()[0].items[0].steps.join(" ")).not.toContain("//localhost");
  });
});

describe("people who feel like SBF", () => {
  it("starts with her five, takes more, and never gives Ava a name", async () => {
    const { db } = await testDb();
    expect((await getPeople(db)).map((p) => p.name)).toEqual(["Taylor Swift", "Drew Barrymore", "Reese Witherspoon", "Michelle Obama", "Emma Grede"]);
    await addPerson(db, { name: "Jane Doe", brings: "Jane laughs at herself, and Doe listens" });
    await expect(addPerson(db, { name: "jane doe", brings: "Again" })).rejects.toThrow("already");
    await expect(addPerson(db, { name: "Someone", brings: " " })).rejects.toThrow("what you love");
    const g = await learnedGuidance(db, ["voice"]);
    expect(g).toContain("she laughs at herself");
    for (const p of await getPeople(db)) for (const w of p.name.split(" ")) expect(g).not.toContain(w);
    for (const p of await getPeople(db)) await dropPerson(db, p.id);
    expect(await learnedGuidance(db, ["voice"])).not.toContain("Qualities");
    expect(await learnedGuidance(db, ["voice"])).toContain("expects women to be treated well");
  });
});

describe("the year panel", () => {
  it("covers every week of the year from its first Monday", () => {
    const w = weeksOf(2027);
    expect([w[0], w[1], w.at(-1), w.length]).toEqual(["2026-12-28", "2027-01-04", "2027-12-27", 53]);
  });

  it("puts each post in its Brisbane week and shows the real mix", async () => {
    const { db } = await testDb();
    const now = new Date("2026-12-28T02:00:00Z");
    expect(await yearMoment(db, now)).toMatchObject({ year: 2027, current: "2026-12-28", total: 0, thisWeek: 0 });
    const p = { platform: "instagram", format: "post", hook: "h", caption: "c", callToAction: "a", status: "saved" };
    await db.insert(posts).values([
      { ...p, category: "confidence", scheduledAt: new Date("2027-01-03T13:59:00Z") }, // Sunday 11:59 pm
      { ...p, category: "confidence", scheduledAt: new Date("2027-01-03T14:00:00Z") }, // Monday midnight
      { ...p, category: "humour", scheduledAt: new Date("2027-01-05T00:00:00Z") },
      { ...p, category: "humour", scheduledAt: new Date("2027-01-05T00:00:00Z"), isDemo: true },
      { ...p, category: "humour", scheduledAt: new Date("2027-01-05T00:00:00Z"), status: "denied" },
      { ...p, category: "humour", scheduledAt: null },
    ] as (typeof posts.$inferInsert)[]);
    const m = await yearMoment(db, now);
    expect(m.weeks.slice(0, 2).map((w) => w.posts)).toEqual([1, 2]);
    expect(m.weeks[0].days).toEqual([0, 0, 0, 0, 0, 0, 1]);
    expect(m.names).toEqual([expect.objectContaining({ date: "2027-01-03" })]);
    expect(m.weeks[1].days).toEqual([1, 1, 0, 0, 0, 0, 0]);
    expect(m.mix.find((x) => x.category === "confidence")).toMatchObject({ aim: 15, now: 67 });
    expect(m.mix.find((x) => x.category === "style")).toMatchObject({ now: 0 });
  });

  it("counts up without changing how a number is written", () => {
    expect([partway("1,240", 0.5), partway("4.2%", 0.5), partway("–", 0.5), partway("$12.50 each", 1)]).toEqual(["620", "2.1%", "–", "$12.50 each"]);
  });
});

describe("the human touch and the signature series", () => {
  it("notices what gives a caption away, and leaves a real one alone", () => {
    const flat = humanNotes("You've got this. It's not about being perfect, it's about being present. Rest, reflect and renew. Breathe, believe and begin.");
    expect(flat.length).toBeGreaterThanOrEqual(4);
    expect(humanNotes("I ate toast over the sink at ten past nine and cried a bit, and then my sister rang about nothing. We talked for an hour.")).toEqual([]);
  });
  it("gives Ava her words, and never lets a gap go out", async () => {
    const { db } = await testDb();
    await addOwnWord(db, "Righto, kettle's on");
    expect(await learnedGuidance(db, ["voice"])).toContain("Righto, kettle's on");
    expect(checkBrandCopy({ caption: "[Her own words here]" })[0]).toMatchObject({ rule: "unfinished", severity: "block" });
    await dropOwnWord(db, (await getSetting(db, "ownWords"))[0].id);
    expect(await learnedGuidance(db, ["voice"])).not.toContain("kettle");
  });
  it("makes four drafts a week apart, with the gaps marked", async () => {
    const { db } = await testDb();
    const setId = await startEpisode(db, { id: null, email: "test@example.com" }, { her: "Ana Silva", day: "2099-01-01" });
    const rows = (await db.select().from(posts).where(eq(posts.setId, setId))).sort((a, b) => a.scheduledAt!.getTime() - b.scheduledAt!.getTime());
    expect(rows.map((r) => r.hook)).toEqual(["This is Ana.", "What Ana rarely says.", "Who Ana rings first.", "Now you know Ana."]);
    expect(rows[3].scheduledAt!.getTime() - rows[0].scheduledAt!.getTime()).toBe(21 * 86400_000);
    for (const r of rows) expect(r.brandIssues?.some((i) => i.rule === "unfinished")).toBe(true);
    await expect(startEpisode(db, { id: null, email: "t@example.com" }, { her: " " })).rejects.toThrow("first name");
  });
});
