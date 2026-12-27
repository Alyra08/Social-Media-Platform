/** Each studio stage owns one core colour, shown with its own light tint wherever the stage appears (brand guide pairs). */
export type StageTone = { solid: string; tint: string; icon: string };

export const STAGE_TONE: Record<string, StageTone> = {
  Find: { solid: "bg-signal", tint: "bg-redmist", icon: "text-white" },
  Create: { solid: "bg-gold", tint: "bg-peachcream", icon: "text-ink" },
  Publish: { solid: "bg-tangerine", tint: "bg-peach", icon: "text-white" },
  Community: { solid: "bg-rose", tint: "bg-candy", icon: "text-ink" },
  Learn: { solid: "bg-hot", tint: "bg-rosemist", icon: "text-white" },
  "Set up": { solid: "bg-blush", tint: "bg-shell", icon: "text-ink" },
};

/** The Overview numbers its stages; the side menu names them. */
export const STAGE_NAME: Record<string, string> = { "1": "Find", "2": "Create", "3": "Publish", "4": "Community", "5": "Learn", "6": "Set up" };
