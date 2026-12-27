import { describe, expect, it } from "vitest";
import { daySummary } from "@/components/week-tile";

const p = (format: string, status = "scheduled") => ({ format, status });

describe("week tile day summary", () => {
  it("names each format once and counts repeats", () => {
    expect(daySummary([p("carousel"), p("story")])).toBe("Carousel, Story");
    expect(daySummary([p("story"), p("story")])).toBe("2 Stories");
    expect(daySummary([p("reel"), p("reel")])).toBe("2 Reels");
    expect(daySummary([p("sunday-note")])).toBe("Sunday note");
  });
  it("says posted only when the whole day is out", () => {
    expect(daySummary([p("reel", "published")])).toBe("Reel, posted");
    expect(daySummary([p("reel", "published"), p("story")])).toBe("Reel, Story");
  });
});
