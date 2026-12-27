/** The five content types on the social calendar, each with one brand colour (full strength for keys, 20% for tiles). */
type Kind = { key: string; label: string; solid: string; tint: string };
export const CONTENT_KINDS: Kind[] = [
  { key: "video", label: "Reel or video", solid: "bg-hot", tint: "bg-rosemist" },
  { key: "carousel", label: "Carousel", solid: "bg-gold", tint: "bg-peachcream" },
  { key: "story", label: "Story", solid: "bg-rose", tint: "bg-candy" },
  { key: "post", label: "Post", solid: "bg-blush", tint: "bg-shell" },
  { key: "note", label: "Sunday note", solid: "bg-tangerine", tint: "bg-peach" },
];

export function kindOf(format: string, platform: string): Kind {
  const f = format.toLowerCase();
  const key = platform === "newsletter" ? "note" : /reel|video|short/.test(f) ? "video" : /carousel/.test(f) ? "carousel" : /story/.test(f) ? "story" : "post";
  return CONTENT_KINDS.find((k) => k.key === key)!;
}
