import { checkLine } from "./reels";

/**
 * Say it again: one post that landed, opened five ways for five women, then read three days later against her own numbers.
 * Left out on purpose: five to ten a day, and hidden words on the video.
 * No database or server imports, so the page can use it in the browser.
 */
export type Way = { id: string; who: string; shape: string; example: string };

/** Five women who need the same post for different reasons. */
export const WAYS: Way[] = [
  { id: "living", who: "She's in it now", shape: "You [the small thing she does so nobody notices].", example: "You say you're fine before she's finished asking." },
  { id: "through", who: "She's been through it", shape: "If I had it again, I'd [the first thing you'd do].", example: "If I had it again, I'd tell one friend in the first week." },
  { id: "friend", who: "She's worried about a friend", shape: "For the woman whose friend has [what's changed].", example: "For the woman whose friend has gone quiet since the baby." },
  { id: "hiding", who: "She'd never say it out loud", shape: "Nobody tells you [the part people leave out].", example: "Nobody tells you how long you can miss someone who's still alive." },
  { id: "searching", who: "She's searching at midnight", shape: "[The question, in the words she'd type]?", example: "Why do I feel lonely when I'm married?" },
];

export const TEST_HOURS = 72;
/** Fewer people than this and the numbers are mostly chance. A rule of thumb, not a statistic. */
export const TEST_MIN_REACH = 100;

export type Result = { reach: number; shares: number; saves: number };
export type Test = { id: string; post: string; way: string; line: string; postedAt: string; result?: Result };

/** Shares and saves for every 1,000 people reached. */
export const keptPer1000 = (r: Result) => Math.round(((r.shares + r.saves) / r.reach) * 10_000) / 10;

export type TestState = { state: "waiting"; hours: number } | { state: "ready" } | { state: "small" } | { state: "read"; kept: number; best: boolean };

/** Where one test is up to. "Best" needs another opening of the same post to beat, and never goes to a result of nothing. */
export function testState(t: Test, all: Test[], now: Date): TestState {
  if (!t.result) {
    const left = Date.parse(t.postedAt) + TEST_HOURS * 3600_000 - now.getTime();
    return left > 0 ? { state: "waiting", hours: Math.ceil(left / 3600_000) } : { state: "ready" };
  }
  if (t.result.reach < TEST_MIN_REACH) return { state: "small" };
  const kept = keptPer1000(t.result);
  const others = all.filter((x) => x.post === t.post && x.id !== t.id && x.result && x.result.reach >= TEST_MIN_REACH).map((x) => keptPer1000(x.result!));
  return { state: "read", kept, best: kept > 0 && others.length > 0 && others.every((o) => kept > o) };
}

/** What to do next, in one plain sentence. */
export function nextStep(s: TestState): string {
  if (s.state === "waiting") return s.hours > 24 ? `Leave it alone for another ${Math.ceil(s.hours / 24)} days.` : "Nearly there. Look tomorrow.";
  if (s.state === "ready") return "Three days are up. Add the numbers from Instagram.";
  if (s.state === "small") return "Too few women saw it to tell. Try this opening again on another day.";
  if (s.best) return "This opening did best so far. Share it with everyone, then write a new post on the same subject.";
  return "Keep the clip and try a different opening. If it needed saying, it still counted.";
}

export type Again = { ways: { id: string; line: string }[]; search: string };
export const lineOk = (line: string) => checkLine(line).notes.every((n) => n.ok);
