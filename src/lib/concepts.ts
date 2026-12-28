/** The Brand Concept Centre: what the owner loves, why, and what SBF learns from it. No server imports, so the page can use it too. */
export const LIKES = ["Colour", "Movement", "Layout", "Lettering", "Pictures", "Words", "The idea"] as const;
export type Like = (typeof LIKES)[number];

export const BOARDS = ["Look and feel", "Content ideas", "Layouts and planners", "Brand rules", "Words", "Website", "Events and gifts"] as const;

export type Lesson = { works: string; ours: string; leave: string };
export const FEED_WAYS = {
  repost: { label: "Repost it", hint: "Use Instagram's Repost button. It credits the maker for you, and it shows in your Reposts tab, not your grid." },
  ask: { label: "Share it on my grid", hint: "It's someone else's work, so it needs their yes first. Their name goes in the caption." },
  ours: { label: "Make my own version", hint: "Take the idea, not the words or the pictures. Make it sound like you." },
  mine: { label: "It's already mine", hint: "You made it, so it can go straight to a draft." },
} as const;
export type FeedWay = keyof typeof FEED_WAYS;
export type Feed = { way: FeedWay; by?: string; asked?: string; yes?: string; done?: string; post?: string };

/** What has to happen next, in a few words. */
export function feedNext(f: Feed): string {
  if (f.done) return "Shared";
  if (f.post) return "Draft made";
  if (f.way === "ask") return f.yes ? "They said yes" : f.asked ? "Waiting for a yes" : "Ask first";
  return { repost: "Ready to repost", ours: "Ready to make", mine: "Ready to post" }[f.way];
}
/** Only the owner's own work, or work with a yes, can become a post here. */
export const canDraft = (f: Feed) => f.way === "mine" || (f.way === "ask" && Boolean(f.yes));

export const askMessage = (by?: string) =>
  `Hi${by ? ` ${by}` : ""}, I run Simply Being Female, a community for women. I love this post of yours and I'd like to share it on our page, with your name in the first line and a link back to you. Would you be happy with that? If not, that's completely fine, and thank you for making it.`;

export type ConceptData = {
  link?: string;
  why?: string;
  likes: Like[];
  board: string;
  colours: string[];
  /** A post she wants on her own feed, and how it gets there fairly. */
  feed?: Feed;
  /** Lead references are the ones Ava and the design studio work from. */
  lead?: boolean;
  hidden?: boolean;
  lesson?: Lesson;
  /** Where an earlier image came from, so it's never brought in twice. */
  from?: string;
};
export type Concept = ConceptData & { id: string; name: string; mime: string | null; at: string };

export const LEADS_MAX = 8;
export const CONCEPT_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "video/quicktime", "application/pdf"];

/** The five main brand colours (the owner's lipstick palette), for naming what a picture is closest to. */
const NEAR: [string, [number, number, number]][] = [
  ["Lipstick Red", [188, 0, 7]],
  ["Fierce Pink", [235, 65, 123]],
  ["Coral", [252, 147, 137]],
  ["Vermilion", [237, 76, 60]],
  ["Sunshine", [246, 220, 75]],
  ["Poster Pink", [250, 198, 212]],
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const apart = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The brand colour a shade could become, or null when nothing in the palette is near it. */
export function nearestBrand(hex: string): string | null {
  const c = rgb(hex);
  if (Math.max(...c) - Math.min(...c) < 28) return "Neutral";
  const [name, d] = NEAR.map(([n, brand]) => [n, apart(rgb(hex), brand)] as const).sort((a, b) => a[1] - b[1])[0];
  return d < 110 ? name : null;
}

/** The five main colours in a picture, from its raw pixels. Shades that look alike are counted once. */
export function mainColours(px: ArrayLike<number>, want = 5): string[] {
  const seen = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const key = ((px[i] >> 5) << 6) | ((px[i + 1] >> 5) << 3) | (px[i + 2] >> 5);
    const s = seen.get(key) ?? [0, 0, 0, 0];
    seen.set(key, [s[0] + px[i], s[1] + px[i + 1], s[2] + px[i + 2], s[3] + 1]);
  }
  const all = [...seen.values()].map(([r, g, b, n]) => ({ c: [r / n, g / n, b / n].map(Math.round), n })).sort((a, b) => b.n - a.n);
  const out: number[][] = [];
  for (const { c } of all) {
    if (out.length === want) break;
    if (out.every((o) => apart(o, c) > 48)) out.push(c);
  }
  return out.map((c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`);
}

/** The first thing in the Centre: the planner Reel, watched frame by frame on 28 December 2026. */
export const PLANNER_REEL = {
  name: "A 2027 planner that comes alive",
  data: {
    link: "https://www.instagram.com/lykkenaenfeldt/reel/DhJcc64Bb-S/",
    why: "I like the animations, the gradients of colours blended together, the interactive features and the layout.",
    likes: ["Movement", "Colour", "Layout"],
    board: "Look and feel",
    colours: [],
    lead: true,
    from: "reel:DhJcc64Bb-S",
    lesson: {
      works: "It opens with a feeling before any information: six words circle, swirl into a warm light and become the year. After that, every number counts up and every chart draws itself. Pale colours melt into each other behind plain white cards, so it stays calm.",
      ours: "Your year now opens the same way, with SBF's words. The Overview has a blended panel with this week's ring, a colour petal for each subject, all the weeks of the year and a daily check-in. Charts draw themselves, and lead references overlap like a vision board.",
      leave: "Water tracking, habit streaks and life scores. They measure her, and SBF doesn't.",
    },
  } satisfies ConceptData,
};
