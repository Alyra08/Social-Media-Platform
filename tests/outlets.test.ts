import { describe, expect, it } from "vitest";
import { getOutletMarks, OUTLETS, REGIONS, setOutletMark, TO_CHECK } from "@/lib/outlets";
import { setSetting } from "@/lib/system";
import { testDb } from "./helpers";

describe("the outlets", () => {
  it("covers every region, with unique ids and secure links", () => {
    for (const r of REGIONS) expect(OUTLETS.some((o) => o.region === r)).toBe(true);
    expect(new Set(OUTLETS.map((o) => o.id)).size).toBe(OUTLETS.length);
    for (const o of [...OUTLETS, ...TO_CHECK]) expect(o.href).toMatch(/^https:\/\//);
  });

  it("keeps to the brand's punctuation", () => {
    // that's life! is the magazine's own name.
    expect(JSON.stringify([OUTLETS, TO_CHECK]).replace("that's life!", "")).not.toMatch(/!|—|\p{Extended_Pictographic}/u);
  });
});

describe("where a story has gone", () => {
  it("marks sent, then published, then clears, without touching the others", async () => {
    const { db } = await testDb();
    await setOutletMark(db, "wellbeing", "sent");
    await setOutletMark(db, "big-issue", "sent");
    await setOutletMark(db, "big-issue", "published");
    expect(await getOutletMarks(db)).toEqual({ wellbeing: "sent", "big-issue": "published" });
    await setOutletMark(db, "wellbeing", null);
    expect(await getOutletMarks(db)).toEqual({ "big-issue": "published" });
  });

  it("refuses unknown outlets and statuses, and ignores outlets since removed", async () => {
    const { db } = await testDb();
    await expect(setOutletMark(db, "nowhere", "sent")).rejects.toThrow();
    await expect(setOutletMark(db, "wellbeing", "lost" as never)).rejects.toThrow();
    await setSetting(db, "outlets", { gone: "sent" });
    expect(await getOutletMarks(db)).toEqual({});
  });
});
