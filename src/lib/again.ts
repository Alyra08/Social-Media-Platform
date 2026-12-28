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

/** An opening has to win this often, each time against another opening of the same post, before anyone leans on it. */
export const LEAN_WINS = 2;
export type WayScore = { id: string; who: string; wins: number; compared: number };

/** How each opening has done, counting only posts where two or more different openings reached enough women to compare. */
export function wayScores(tests: Test[]): WayScore[] {
  const fair = new Map<string, Test[]>();
  for (const t of tests) if (t.result && t.result.reach >= TEST_MIN_REACH) fair.set(t.post, [...(fair.get(t.post) ?? []), t]);
  const score = new Map(WAYS.map((w) => [w.id, { id: w.id, who: w.who, wins: 0, compared: 0 }]));
  for (const group of fair.values()) {
    // The same opening tried twice on one post counts once, at its best.
    const best = new Map<string, number>();
    for (const t of group) best.set(t.way, Math.max(best.get(t.way) ?? 0, keptPer1000(t.result!)));
    if (best.size < 2) continue;
    const top = Math.max(...best.values());
    const winners = [...best].filter(([, k]) => k === top && top > 0);
    for (const id of best.keys()) {
      const s = score.get(id);
      if (s) s.compared++;
    }
    const won = winners.length === 1 ? score.get(winners[0][0]) : undefined;
    if (won) won.wins++;
  }
  return [...score.values()];
}

/** The one opening that's ahead, or null while it's too early or too close to say. */
export function leaning(scores: WayScore[]): WayScore | null {
  const [first, second] = [...scores].sort((a, b) => b.wins - a.wins);
  return first && first.wins >= LEAN_WINS && first.wins > (second?.wins ?? 0) ? first : null;
}

/** What Ava is told before she writes. Empty until there's something real to say. */
export function trialGuidance(tests: Test[]): string {
  const lead = leaning(wayScores(tests));
  const way = lead && WAYS.find((w) => w.id === lead.id);
  if (!lead || !way) return "";
  return `What the owner's own trial Reels show (a lean, not a rule; the brand brief and what the post needs always come first):\n- Openings for "${way.who}" were sent and saved most in ${lead.wins} of ${lead.compared} fair comparisons. Shape: ${way.shape} Consider it when it suits the subject, and never use it for every post.`;
}

export type Again = { ways: { id: string; line: string }[]; search: string };
export const lineOk = (line: string) => checkLine(line).notes.every((n) => n.ok);
