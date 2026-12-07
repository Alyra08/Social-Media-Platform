import { checkBrandCopy } from "./check";
import type { DesignParams } from "@/db/schema";
import { checkDesign } from "../design/editor-rules";

/**
 * Brand review: a score, a pass/fail checklist against the brief and safe automatic fixes.
 * Automatic fixes only touch mechanics (punctuation, emoji, spelling, avoid-list swaps, vague
 * calls to action). Anything that needs judgement, like an unsourced statistic, is left for the owner.
 */

export const COPY_RULES: { rule: string; label: string }[] = [
  { rule: "no-exclamation", label: "No exclamation marks" },
  { rule: "no-emoji", label: "No emoji (✦ is the only glyph)" },
  { rule: "avoid-word", label: "No avoid-list words" },
  { rule: "no-war-language", label: "No battle or army language" },
  { rule: "cta", label: "Call to action says what happens" },
  { rule: "fixed-tagline", label: "Fixed tagline kept word for word" },
  { rule: "unverified-figure", label: "Figures have a verified source" },
  { rule: "british-spelling", label: "British spelling" },
  { rule: "sentence-case", label: "Sentence case (no typed capitals)" },
  { rule: "headline-full-stop", label: "Short headline ends with a full stop" },
];

const SWAPS: [RegExp, string][] = [
  [/\bempowering\b/gi, "backing"],
  [/\bempowers\b/gi, "backs"],
  [/\bempowered\b/gi, "backed"],
  [/\bempower\b/gi, "back"],
  [/\bjourneys\b/gi, "paths"],
  [/\bjourney\b/gi, "path"],
  [/\bunlocking\b/gi, "opening"],
  [/\bunlocks\b/gi, "opens"],
  [/\bunlocked\b/gi, "opened"],
  [/\bunlock\b/gi, "open"],
  [/\belevating\b/gi, "raising"],
  [/\belevated\b/gi, "raised"],
  [/\belevates\b/gi, "raises"],
  [/\belevate\b/gi, "raise"],
  [/\bgame[- ]?changing\b/gi, "big"],
  [/\bgame[- ]?changer\b/gi, "big shift"],
  [/\bgirl ?boss(es)?\b/gi, "founder"],
  [/\bqueens\b/gi, "women"],
  [/\bqueen\b/gi, "woman"],
  [/\bslaying\b/gi, "nailing"],
  [/\bslayed\b/gi, "nailed"],
  [/\bslays?\b/gi, "nail"],
  [/we'?re on a mission to/gi, "we're here to"],
  [/\bfight(s|ing)? back\b/gi, "push back"],
  [/\bclick here\b/gi, "read the full story"],
  [/\blearn more\b/gi, "read the full story"],
  [/\bcolou?r(s|ed|ful)?\b/gi, "colour$1"],
  [/\bfavorite(s)?\b/gi, "favourite$1"],
  [/\bbehavior(s)?\b/gi, "behaviour$1"],
  [/\bcenter(s|ed)?\b/gi, "centre$1"],
  [/\borganiz(e|ed|es|ing|ation)\b/gi, "organis$1"],
  [/\brecogniz(e|ed|es|ing)\b/gi, "recognis$1"],
  [/\bprioritiz(e|ed|es|ing)\b/gi, "prioritis$1"],
  [/\bapologiz(e|ed|es|ing)\b/gi, "apologis$1"],
  [/\blabor\b/gi, "labour"],
  [/\bjudgment\b/gi, "judgement"],
];

const EMOJI_ALL = /(?!✦)[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}]/gu;

/** Keep the original word's capitalisation when swapping. */
function matchCase(src: string, out: string) {
  if (src === src.toUpperCase() && /[A-Z]/.test(src)) return out.toUpperCase();
  if (src[0] === src[0].toUpperCase()) return out[0].toUpperCase() + out.slice(1);
  return out;
}

export function autoFixCopy(text: string): { text: string; changes: string[] } {
  let t = text;
  const changes: string[] = [];
  if (t.match(EMOJI_ALL)) {
    t = t.replace(EMOJI_ALL, "").replace(/[ \t]{2,}/g, " ").replace(/ +([.,;:?])/g, "$1");
    changes.push("Removed emoji.");
  }
  if (t.includes("!")) {
    t = t.replace(/!+\?/g, "?").replace(/\?!+/g, "?").replace(/!+/g, ".").replace(/\.{2,}/g, ".");
    changes.push("Changed exclamation marks to full stops.");
  }
  for (const [re, to] of SWAPS) {
    t = t.replace(re, (m: string, g1: unknown) => {
      const out = matchCase(m, to.replace("$1", typeof g1 === "string" ? g1 : ""));
      if (out !== m) changes.push(`“${m}” → “${out}”`);
      return out;
    });
  }
  return { text: t, changes: [...new Set(changes)] };
}

export type CopyReview = {
  score: number;
  verdict: string;
  issues: { severity: "block" | "warn"; rule: string; detail: string }[];
  checklist: { label: string; ok: boolean }[];
  fixed: string | null;
  changes: string[];
  stats: { words: number; characters: number; hashtags: number };
};

export function reviewCopy(text: string, kind: "caption" | "headline" | "email" = "caption"): CopyReview {
  const input = kind === "headline" ? { hook: text } : { caption: text, hashtags: (text.match(/#\w+/g) ?? []).map((h) => h.slice(1)) };
  const issues = checkBrandCopy(input).map((i) => ({ severity: i.severity, rule: i.rule, detail: i.detail }));
  const failed = new Set(issues.map((i) => i.rule));
  const blocks = issues.filter((i) => i.severity === "block").length;
  const warns = issues.length - blocks;
  const score = Math.max(0, 100 - blocks * 18 - warns * 6);
  const fix = autoFixCopy(text);
  return {
    score,
    verdict: score >= 90 ? "On brand." : score >= 70 ? "Nearly there." : "Needs work before it goes anywhere.",
    issues,
    checklist: COPY_RULES.filter((r) => kind === "headline" || r.rule !== "headline-full-stop").map((r) => ({ label: r.label, ok: !failed.has(r.rule) })),
    fixed: fix.changes.length ? fix.text : null,
    changes: fix.changes,
    stats: { words: text.trim() ? text.trim().split(/\s+/).length : 0, characters: text.length, hashtags: (text.match(/#\w+/g) ?? []).length },
  };
}

/** Platform standards for images (pixels, and the file-size limit networks accept). */
export const IMAGE_STANDARDS: Record<string, { label: string; w: number; h: number; maxMb: number }> = {
  ig_portrait: { label: "Instagram feed post 4:5", w: 1080, h: 1350, maxMb: 8 },
  ig_square: { label: "Instagram square 1:1", w: 1080, h: 1080, maxMb: 8 },
  story: { label: "Story / Reel 9:16", w: 1080, h: 1920, maxMb: 8 },
  facebook: { label: "Facebook 1.91:1", w: 1200, h: 630, maxMb: 10 },
  linkedin: { label: "LinkedIn 1.91:1", w: 1200, h: 627, maxMb: 8 },
  pinterest: { label: "Pinterest 2:3", w: 1000, h: 1500, maxMb: 20 },
  x: { label: "X, Threads, Bluesky 16:9", w: 1600, h: 900, maxMb: 5 },
};

export type DesignReview = { score: number; verdict: string; checklist: { label: string; ok: boolean; detail?: string }[]; notes: string[] };

/** Check an image against a platform standard (shape, resolution, file size) and, for studio designs, the brand rules. */
export function reviewDesign(opts: { w: number; h: number; bytes: number; target: string; params?: DesignParams | null }): DesignReview {
  const std = IMAGE_STANDARDS[opts.target] ?? IMAGE_STANDARDS.ig_portrait;
  const ratio = opts.w / opts.h;
  const want = std.w / std.h;
  const ratioOk = Math.abs(ratio - want) / want < 0.03;
  const resOk = opts.w >= std.w * 0.95 && opts.h >= std.h * 0.95;
  const sizeOk = opts.bytes <= std.maxMb * 1024 * 1024;
  const checklist: DesignReview["checklist"] = [
    { label: `Shape matches ${std.label}`, ok: ratioOk, detail: ratioOk ? undefined : `This image is ${opts.w}×${opts.h}. It will be cropped; resize it to ${std.w}×${std.h}.` },
    { label: `At least ${std.w}×${std.h} pixels`, ok: resOk, detail: resOk ? undefined : "Low resolution can look soft once the network compresses it." },
    { label: `Under ${std.maxMb} MB`, ok: sizeOk, detail: sizeOk ? undefined : `It's ${(opts.bytes / 1024 / 1024).toFixed(1)} MB.` },
  ];
  const notes: string[] = [];
  if (opts.params) {
    const issues = checkDesign(opts.params);
    checklist.push({ label: "Words on the design follow the brief", ok: !issues.some((i) => i.severity === "block"), detail: issues.filter((i) => i.severity === "block").map((i) => i.detail).join(" ") || undefined });
    checklist.push({ label: "No brand notes", ok: issues.length === 0, detail: issues.filter((i) => i.severity === "warn").map((i) => i.detail).join(" ") || undefined });
  } else {
    notes.push("Uploaded and Canva artwork is checked for size and shape. Look over the words yourself: no exclamation marks, no emoji, sentence case, and one bright colour leading.");
  }
  const fails = checklist.filter((c) => !c.ok).length;
  const score = Math.max(0, 100 - fails * 20);
  return { score, verdict: score >= 90 ? "Ready for this platform." : score >= 60 ? "Usable with a fix or two." : "Fix before sending.", checklist, notes };
}
