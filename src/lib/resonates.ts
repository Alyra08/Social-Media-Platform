/**
 * What resonates: the owner's own record of posts and what they did.
 * Saves and shares on other women's accounts are private, so those boxes stay empty rather than guessed.
 * No database or server imports, so the page can use it in the browser.
 */
export const SUBJECTS = [
  { id: "load", name: "The mental load" },
  { id: "lonely", name: "Loneliness" },
  { id: "mum", name: "Motherhood, honestly" },
  { id: "friend", name: "Friendship and belonging" },
  { id: "worth", name: "Self-worth and boundaries" },
  { id: "love", name: "Love and relationships" },
  { id: "body", name: "Body and health" },
  { id: "money", name: "Money and work" },
  { id: "equal", name: "Equality and safety" },
  { id: "laugh", name: "Something to laugh at" },
  { id: "other", name: "Something else" },
] as const;

export const SHAPES = [
  { id: "face", name: "Talking to camera" },
  { id: "talk", name: "Part of a conversation" },
  { id: "sketch", name: "A sketch or a joke" },
  { id: "carousel", name: "Carousel" },
  { id: "words", name: "Words on a picture" },
  { id: "photo", name: "Photo" },
  { id: "story", name: "Story" },
] as const;

export const NUMBERS = [
  { id: "reach", name: "Reached or viewed" },
  { id: "likes", name: "Likes" },
  { id: "comments", name: "Comments" },
  { id: "shares", name: "Shares" },
  { id: "saves", name: "Saves" },
  { id: "follows", name: "New followers" },
] as const;

export type NumberId = (typeof NUMBERS)[number]["id"];
export type Entry = {
  id: string;
  mine: boolean;
  /** Her first line, or whose post it is and what it says. */
  title: string;
  link: string;
  subject: string;
  shape: string;
  note: string;
  /** Empty when it can't be seen. Never a guess. */
  numbers: Partial<Record<NumberId, number>>;
  /** YYYY-MM-DD */
  date: string;
};

/** Fewer people than this and the numbers are mostly chance. A rule of thumb, not a statistic. */
export const MIN_REACH = 100;
/** Posts needed in a group before anyone leans on it. */
export const MIN_POSTS = 3;

/** Shares and saves for every 1,000 people reached, only when all three numbers are there. */
export function keptPer1000(e: Entry): number | null {
  const { reach, shares, saves } = e.numbers;
  if (reach === undefined || shares === undefined || saves === undefined || reach < MIN_REACH) return null;
  return Math.round(((shares + saves) / reach) * 10_000) / 10;
}

export type Group = { id: string; name: string; posts: number; kept: number; enough: boolean };

/** Her own posts only, grouped by subject or by shape, best first. Each group is its middle post, so one lucky post can't lead. */
export function groups(entries: Entry[], by: "subject" | "shape"): Group[] {
  const names = new Map<string, string>((by === "subject" ? SUBJECTS : SHAPES).map((x) => [x.id, x.name]));
  const found = new Map<string, number[]>();
  for (const e of entries) {
    const k = e.mine ? keptPer1000(e) : null;
    if (k !== null) found.set(e[by], [...(found.get(e[by]) ?? []), k]);
  }
  return [...found]
    .map(([id, all]) => {
      const s = all.sort((a, b) => a - b);
      const mid = s.length >> 1;
      const kept = s.length % 2 ? s[mid] : Math.round(((s[mid - 1] + s[mid]) / 2) * 10) / 10;
      return { id, name: names.get(id) ?? id, posts: s.length, kept, enough: s.length >= MIN_POSTS };
    })
    .sort((a, b) => Number(b.enough) - Number(a.enough) || b.kept - a.kept);
}

/** A leader needs another group with enough posts to beat, and a clear win over it. */
export function leader(g: Group[]): Group | null {
  const fair = g.filter((x) => x.enough);
  return fair.length > 1 && fair[0].kept > fair[1].kept ? fair[0] : null;
}

/** One line for Ava, and nothing at all until her own numbers earn it. */
export function resonatesGuidance(entries: Entry[]): string {
  const subject = leader(groups(entries, "subject"));
  const shape = leader(groups(entries, "shape"));
  const lines = [
    subject && subject.id !== "other" ? `- Subject her readers send and save most so far: ${subject.name}.` : "",
    shape ? `- Format they send and save most so far: ${shape.name}.` : "",
  ].filter(Boolean);
  return lines.length ? `From the owner's own recorded posts (lean this way when it suits the subject, keep trying the others, and the brand brief always wins):\n${lines.join("\n")}` : "";
}
