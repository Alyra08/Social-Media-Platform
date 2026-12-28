import type { DesignParams } from "@/db/schema";

/** SBF's signature series (28 December 2026). It carries the owner's podcast idea onto the feed, one woman a month. */
export const SIGNATURE = {
  name: "The Real Her",
  line: "Meet her first. Find out what she's known for last.",
  about: "One real woman a month, told in four parts. You get to know her the way you'd get to know a friend, from the small things in. What she does for a living comes at the very end, once it's the least interesting thing about her.",
};

export type Part = { n: number; name: string; hook: (her: string) => string; caption: (her: string) => string; shape: string; ask: string; look: Pick<DesignParams, "layout" | "lead" | "canvas" | "motifs" | "script"> };

export const PARTS: Part[] = [
  {
    n: 1,
    name: "Meet her",
    hook: (h) => `This is ${h}.`,
    caption: (h) => `[One ordinary, exact thing about ${h}: what's on her kitchen bench, or what she was laughing at when you met]\n\nI'm not going to tell you what she does. That's part four. Meet her first.\n\n[Two or three sentences in her own words]`,
    shape: "Reel or a single picture. Her hands, her kitchen, her voice. No job title.",
    ask: "Who are you when nobody needs anything from you?",
    look: { layout: "arch", lead: "signal", canvas: "blush", script: "hello.", motifs: ["flower"] },
  },
  {
    n: 2,
    name: "The bit she rarely says",
    hook: (h) => `What ${h} rarely says.`,
    caption: (h) => `[The thing people thank ${h} for that isn't really her, or the story that's true and still not the whole truth]\n\n[What she said next, word for word]\n\nHas anyone ever got you slightly wrong like that?`,
    shape: "Carousel, five slides. One sentence of hers to each slide.",
    ask: "What do people thank you for that isn't really you?",
    look: { layout: "arch", lead: "hot", canvas: "candy", script: "honestly.", motifs: ["flower"] },
  },
  {
    n: 3,
    name: "Who she rings first",
    hook: (h) => `Who ${h} rings first.`,
    caption: (h) => `[Who it is, and the last thing they talked about]\n\n[What ${h} says about being looked after]\n\nWho do you ring first? Tell her today.`,
    shape: "Reel, thirty seconds. Let her tell it, and leave the laugh in.",
    ask: "Who sees you tired?",
    look: { layout: "arch", lead: "tangerine", canvas: "peachCream", script: "together.", motifs: ["flower"] },
  },
  {
    n: 4,
    name: "Now you know her",
    hook: (h) => `Now you know ${h}.`,
    caption: (h) => `[What the world knows ${h} for, in her own words. If she isn't known for anything, say so proudly]\n\nBut you met her first.\n\n[The one thing she hoped you'd ask]`,
    shape: "Single picture, the only one with her full name. Pin it for the month.",
    ask: "So, what do people usually say when they introduce you?",
    look: { layout: "arch", lead: "signal", canvas: "white", script: "finally.", motifs: ["flower"] },
  },
];

export const ALWAYS: [string, string][] = [
  ["The same first four words", "Every part one opens with \"This is\" and her first name. Nothing before it."],
  ["The same arch", "Her picture sits in SBF's arch. If she'd rather not be seen, it's her hands or her handwriting."],
  ["The same handwritten word", "One word in SBF's script under the headline. One only, as your brand guide says."],
  ["The same flower", "Top right, on every cover."],
  ["The same ending", "\"But you met her first.\""],
];

export const FIRST_FOUR: [string, string][] = [
  ["You", "Go first, so nobody has to do something you haven't."],
  ["A woman who raised you", "An aunt, a grandmother, a neighbour. Record her on your phone at the table."],
  ["Someone who looks after people all day", "A nurse, a carer, a teacher aide. Ask who looks after her."],
  ["A woman with a well-known job", "Now the last part really lands, because we've spent three weeks not saying it."],
];

/** The date of each part: the same weekday, four weeks running. */
export function partDays(start: string): string[] {
  const at = Date.parse(`${start}T00:00:00Z`);
  if (Number.isNaN(at)) return [];
  return PARTS.map((_, i) => new Date(at + i * 7 * 86400_000).toISOString().slice(0, 10));
}
