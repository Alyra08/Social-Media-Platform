import { describe, expect, it } from "vitest";
import { getSetting } from "@/lib/system";
import { addTrial, dropTrial, tickReady } from "@/lib/widen";
import { adNotes, type AdTrial, bestTrial, FIRST_CAMPAIGN, perFollow, perThousand } from "@/lib/widen-plan";
import { testDb } from "./helpers";

const t = (id: string, o: Partial<AdTrial> = {}): AdTrial => ({ id, name: id, spent: 35, reached: 7000, follows: 14, kept: 70, ...o });

describe("widen the circle", () => {
  it("catches words an ad can't use, and leaves an offer alone", () => {
    expect(adNotes("Are you lonely? Come and sit with us.")).toHaveLength(1);
    expect(adNotes("Depression getting you down? Do you have diabetes?")).toHaveLength(1);
    expect(adNotes("The pay gap is still here.")[0].fix).toContain("social issue");
    expect(adNotes("What coercive control looks like on a Tuesday.")[0].fix).toContain("Keep this one free");
    expect(adNotes("A letter for Sunday nights. Get the Sunday note.")).toEqual([]);
    expect(adNotes("We saved you a seat.")).toEqual([]);
  });

  it("plans a first campaign whose own words pass the ad check", () => {
    for (const a of FIRST_CAMPAIGN.ads) expect(adNotes(`${a.on} ${a.words}`), a.name).toEqual([]);
  });

  it("works out what each one cost, and names a best only when there's a real one", () => {
    expect(perThousand(t("a"))).toBe(5);
    expect(perFollow(t("a"))).toBe(2.5);
    expect(perFollow(t("a", { follows: 0 }))).toBeNull();
    expect(bestTrial([t("a")])).toBeNull();
    expect(bestTrial([t("a"), t("b")])).toBeNull();
    expect(bestTrial([t("a"), t("b", { kept: 140 })])).toBe("b");
    expect(bestTrial([t("a", { kept: 0 }), t("b", { kept: 0 })])).toBeNull();
  });

  it("keeps ticks and tries, and refuses numbers that don't make sense", async () => {
    const { db } = await testDb();
    await tickReady(db, "posts", true);
    await tickReady(db, "posts", true);
    expect(await getSetting(db, "adReady")).toEqual(["posts"]);
    await tickReady(db, "posts", false);
    expect(await getSetting(db, "adReady")).toEqual([]);
    await expect(tickReady(db, "nope", true)).rejects.toThrow("isn't on the list");
    const ok = { name: " The  drafts ", spent: 35.004, reached: 7000, follows: 0, kept: 12 };
    await addTrial(db, ok);
    const [one] = await getSetting(db, "adTrials");
    expect(one).toMatchObject({ name: "The drafts", spent: 35, reached: 7000 });
    for (const bad of [{ name: " " }, { spent: 0 }, { spent: NaN }, { reached: 0 }, { reached: 1.5 }, { follows: -1 }]) await expect(addTrial(db, { ...ok, ...bad })).rejects.toThrow();
    await dropTrial(db, one.id);
    expect(await getSetting(db, "adTrials")).toEqual([]);
  });
});
