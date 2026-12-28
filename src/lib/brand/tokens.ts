/** SBF colour system — from the brand brief. Never change without the owner's approval. */
export const colours = {
  // Brights (~30%)
  signal: "#BC0007", // Lipstick Red: the voice. White text.
  hot: "#EB417B", // Fierce Pink: the edge. Large white text only (3.8:1).
  rose: "#FC9389", // Coral: the warmth. Deep Ink text only.
  tangerine: "#ED4C3C", // Vermilion: the energy. Large white text only (3.7:1).
  sunshine: "#F6DC4B", // Sunshine: the wink. Deep Ink text only.
  // Lights (~60%)
  blush: "#FAC6D4", // Poster Pink: the canvas
  shell: "#FEF4F6", // Poster Pink Light: large calm sections, success
  roseMist: "#FBD9E5", // Fierce Pink Light
  candy: "#FEE9E7", // Coral Light
  peach: "#FBDBD8", // Vermilion Light
  peachCream: "#FDF8DB", // Sunshine Light: warnings, tips
  redMist: "#F2CCCD", // Lipstick Red Light: error messages
  // Deeps (~10%)
  deepRed: "#BC0007", // same Lipstick Red: links, small red text, pills
  blushDeep: "#9E1A3D", // Poster Pink, much deeper: small writing on pink tags only
  charcoal: "#5E5857", // all body text on lights
  deepInk: "#3B2A30", // emphasis, success, focus
  white: "#FFFFFF",
} as const;

export type ColourName = keyof typeof colours;

export const brights = ["signal", "hot", "tangerine"] as const;
export const lights = ["blush", "shell", "roseMist", "candy", "peach", "peachCream", "redMist"] as const;

/** Fixed lines that must never be rewritten. */
export const FIXED_TAGLINE = "Unapologetically fierce. Beautifully imperfect.";
export const FIXED_MANIFESTO = "A space for the unapologetically fierce, beautifully imperfect woman.";

export const APPROVED_LINES = [
  "Come as you are. Leave louder.",
  "I left the room first. Now I'm holding the door.",
  "We saved you a seat. It's been warm for a while.",
  "The letter you'd write if you weren't being polite.",
  "I stopped leaving honey on the table.",
];

export const APPROVED_CTAS = [
  "Get the Sunday note",
  "See the next circle",
  "Join the circle",
  "Read the full story",
];

export const WORDS_TO_USE = [
  "out loud", "room", "seat", "table", "door", "together", "honest", "owed", "no gatekeepers", "refuse", "take up space",
];

/** Relative luminance contrast (WCAG 2.x). */
export function contrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.replace("#", ""), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [a, b] = [lum(hexA), lum(hexB)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

/** Text-on-colour rules from the brief. Returns null when allowed, else the reason. */
export function textOnColourViolation(
  background: ColourName,
  text: ColourName,
  opts: { sizePx: number; bold?: boolean },
): string | null {
  if (background === "rose" || background === "sunshine") {
    if (text !== "deepInk") return `Text on ${background === "rose" ? "Coral" : "Sunshine"} must be Deep Ink.`;
  } else if ((brights as readonly string[]).includes(background)) {
    if (text !== "white") return "Text on Lipstick Red, Fierce Pink or Vermilion must be white.";
    const bigEnough = opts.sizePx >= 24 || (opts.bold && opts.sizePx >= 19);
    if (!bigEnough && background !== "signal") return "Small text must not sit on Fierce Pink or Vermilion. Use a Lipstick Red pill with white text.";
  }
  const ratio = contrastRatio(colours[background], colours[text]);
  const large = opts.sizePx >= 24 || (opts.bold && opts.sizePx >= 19);
  if (ratio < (large ? 3 : 4.5)) return `Contrast ${ratio.toFixed(2)}:1 is below WCAG ${large ? "3" : "4.5"}:1.`;
  return null;
}
