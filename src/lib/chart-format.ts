/** Shared (server and browser) chart helpers: number formatting and the validated chart palette. */

/**
 * Categorical chart palette: exact brand colours only (owner rule), ordered so neighbours stay distinct, including
 * for colour-blind readers. Coral and Sunshine are pale on white, so give marks SERIES_EDGE and always show a label.
 */
export const SERIES = ["#BC0007", "#FC9389", "#3B2A30", "#EB417B", "#F6DC4B", "#ED4C3C"];
export const SERIES_EDGE = "inset 0 0 0 1px #3B2A30";

export type Fmt = "int" | "pct" | "money" | "ratio";

export function fmt(v: number, f: Fmt = "int", currency = "AUD") {
  if (f === "pct") return `${(v * 100).toFixed(v > 0 && v < 0.01 ? 2 : 1)}%`;
  if (f === "money") return new Intl.NumberFormat("en-AU", { style: "currency", currency, minimumFractionDigits: v >= 100 || Number.isInteger(v) ? 0 : 2, maximumFractionDigits: v >= 100 || Number.isInteger(v) ? 0 : 2 }).format(v);
  if (f === "ratio") return `${v.toFixed(2)}×`;
  const a = Math.abs(v);
  return a >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M` : a >= 10_000 ? `${Math.round(v / 1000)}K` : a >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(Math.round(v));
}
