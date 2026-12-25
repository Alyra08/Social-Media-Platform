import type { DesignParams } from "@/db/schema";

/** Shared (browser-safe) lists for the design studio: platform sizes and brand looks. */

export type SizeOption = { key: string; group: string; label: string; ratio: string; platform: string; postFormat: string; format: string };

/** Standard sizes per platform. The key is platform:designFormat. */
export const SIZE_OPTIONS: SizeOption[] = [
  { key: "instagram:ig_portrait", group: "Instagram", label: "Feed post", ratio: "4:5", platform: "instagram", postFormat: "post", format: "ig_portrait" },
  { key: "instagram:ig_square", group: "Instagram", label: "Square post", ratio: "1:1", platform: "instagram", postFormat: "post", format: "ig_square" },
  { key: "instagram:story", group: "Instagram", label: "Story", ratio: "9:16", platform: "instagram", postFormat: "story", format: "story" },
  { key: "instagram:carousel", group: "Instagram", label: "Carousel", ratio: "4:5", platform: "instagram", postFormat: "carousel", format: "carousel" },
  { key: "tiktok:reel_cover", group: "Video", label: "TikTok / Reel cover", ratio: "9:16", platform: "tiktok", postFormat: "video", format: "reel_cover" },
  { key: "youtube:reel_cover", group: "Video", label: "YouTube Shorts cover", ratio: "9:16", platform: "youtube", postFormat: "short", format: "reel_cover" },
  { key: "facebook:facebook", group: "Facebook and LinkedIn", label: "Facebook post", ratio: "1.91:1", platform: "facebook", postFormat: "post", format: "facebook" },
  { key: "linkedin:linkedin", group: "Facebook and LinkedIn", label: "LinkedIn post", ratio: "1.91:1", platform: "linkedin", postFormat: "post", format: "linkedin" },
  { key: "pinterest:pinterest", group: "Pinterest", label: "Pinterest pin", ratio: "2:3", platform: "pinterest", postFormat: "pin", format: "pinterest" },
  { key: "x:x", group: "X, Threads and Bluesky", label: "X post", ratio: "16:9", platform: "x", postFormat: "post", format: "x" },
  { key: "threads:x", group: "X, Threads and Bluesky", label: "Threads post", ratio: "16:9", platform: "threads", postFormat: "post", format: "x" },
  { key: "bluesky:x", group: "X, Threads and Bluesky", label: "Bluesky post", ratio: "16:9", platform: "bluesky", postFormat: "post", format: "x" },
];
export const sizeByKey = (k: string) => SIZE_OPTIONS.find((s) => s.key === k);
export const DEFAULT_SIZES = ["instagram:ig_portrait", "instagram:story", "facebook:facebook"];

/** One-click bundles, like Canva's "resize to": common combinations of sizes. */
export const SIZE_BUNDLES: { label: string; keys: string[] }[] = [
  { label: "Instagram set", keys: ["instagram:ig_portrait", "instagram:story", "instagram:ig_square"] },
  { label: "Everywhere", keys: ["instagram:ig_portrait", "instagram:story", "facebook:facebook", "linkedin:linkedin", "pinterest:pinterest", "x:x", "threads:x"] },
  { label: "Video covers", keys: ["tiktok:reel_cover", "youtube:reel_cover", "instagram:story"] },
];

/** Named looks, Canva-template style. Each is a starting point inside the brand rules. */
export type StylePreset = { key: string; name: string; hint: string; set: Pick<DesignParams, "layout" | "lead" | "canvas" | "motifs"> };
export const STYLE_PRESETS: StylePreset[] = [
  { key: "bold-poster", name: "Bold poster", hint: "Red colour field, white type", set: { layout: "poster", lead: "signal", canvas: "blush", motifs: ["arch"] } },
  { key: "editorial", name: "Editorial", hint: "Magazine headline, stripe", set: { layout: "editorial", lead: "signal", canvas: "white", motifs: ["stripe"] } },
  { key: "quote-card", name: "Quote card", hint: "Card on light coral, hearts", set: { layout: "quote", lead: "hot", canvas: "candy", motifs: ["heart"] } },
  { key: "candy-stripe", name: "Candy stripe", hint: "Signature stripe header", set: { layout: "stripe", lead: "hot", canvas: "shell", motifs: ["heart"] } },
  { key: "photo-arch", name: "Photo arch", hint: "Arch for a photo", set: { layout: "arch", lead: "signal", canvas: "blush", motifs: ["flower"] } },
  { key: "pink-poster", name: "Fierce Pink poster", hint: "Fierce Pink field, flower", set: { layout: "poster", lead: "hot", canvas: "candy", motifs: ["flower"] } },
  { key: "soft-editorial", name: "Soft editorial", hint: "Pink canvas, heart", set: { layout: "editorial", lead: "hot", canvas: "roseMist", motifs: ["heart"] } },
  { key: "badge-quote", name: "Badge quote", hint: "Quote card with SBF badge", set: { layout: "quote", lead: "signal", canvas: "peachCream", motifs: ["badge"] } },
];
export const presetByKey = (k: string) => STYLE_PRESETS.find((p) => p.key === k);

/** A size's full name outside its group, e.g. "Instagram story", "LinkedIn post". */
export const sizeName = (s: SizeOption) => (s.platform === "instagram" ? `Instagram ${s.label.toLowerCase()}` : s.label);
