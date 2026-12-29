import { describe, expect, it } from "vitest";
import { checkBrandCopy } from "@/lib/brand/check";
import { FIELDS, PARTS_OF_WORLD, WOMEN, womanOfTheWeek } from "@/lib/women";

describe("women to know", () => {
  it("covers every field and part of the world, once each, with a source", () => {
    expect(new Set(WOMEN.map((w) => w.id)).size).toBe(WOMEN.length);
    for (const f of FIELDS) expect(WOMEN.filter((w) => w.field === f).length).toBeGreaterThan(1);
    for (const r of PARTS_OF_WORLD) expect(WOMEN.filter((w) => w.region === r).length).toBeGreaterThan(2);
    for (const w of WOMEN) {
      expect(w.source).toMatch(/^https:\/\//);
      for (const t of [w.known, w.about, w.unique, w.sbf]) expect(t.length, w.name).toBeGreaterThan(8);
    }
  });
  it("gives women who lead their own place", () => {
    const leaders = WOMEN.filter((w) => w.field === "Leadership");
    expect(leaders.length).toBeGreaterThan(11);
    expect(new Set(leaders.map((w) => w.region)).size).toBeGreaterThan(4);
  });
  it("sounds like SBF", () => {
    for (const w of WOMEN) {
      const text = [w.known, w.about, w.unique, w.sbf, w.note ?? ""].join(" ");
      expect(text, w.name).not.toMatch(/\u2014|!|\b(empower|unlock|elevate|journey)/i);
      expect(checkBrandCopy({ caption: w.sbf }).filter((i) => i.severity === "block"), w.name).toEqual([]);
    }
  });
  it("introduces someone new every Monday, and everyone in turn", () => {
    const sunday = new Date("2026-12-27T13:00:00Z"); // Sunday 11 pm in Brisbane
    const monday = new Date("2026-12-27T14:30:00Z"); // Monday 12:30 am
    expect(womanOfTheWeek(sunday).id).not.toBe(womanOfTheWeek(monday).id);
    expect(womanOfTheWeek(monday).id).toBe(womanOfTheWeek(new Date("2027-01-03T13:59:00Z")).id);
    expect(new Set(WOMEN.map((_, i) => womanOfTheWeek(new Date(monday.getTime() + i * 7 * 86400_000)).id)).size).toBe(WOMEN.length);
  });
});
