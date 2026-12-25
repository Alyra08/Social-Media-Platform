/** Shared (server and browser) chart helpers: number formatting and the validated chart palette. */

/** Categorical chart palette: brand red, pink and coral with deeper gold and raspberry steps. Passes the dataviz validator on white; two sit just under 3:1, so keep the visible labels. */
export const SERIES = ["#BC0007", "#C29500", "#EB417B", "#8C5200", "#F0705F", "#A3164F"];

export type Fmt = "int" | "pct" | "money" | "ratio";

export function fmt(v: number, f: Fmt = "int", currency = "AUD") {
  if (f === "pct") return `${(v * 100).toFixed(v > 0 && v < 0.01 ? 2 : 1)}%`;
  if (f === "money") return new Intl.NumberFormat("en-AU", { style: "currency", currency, minimumFractionDigits: v >= 100 || Number.isInteger(v) ? 0 : 2, maximumFractionDigits: v >= 100 || Number.isInteger(v) ? 0 : 2 }).format(v);
  if (f === "ratio") return `${v.toFixed(2)}×`;
  const a = Math.abs(v);
  return a >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M` : a >= 10_000 ? `${Math.round(v / 1000)}K` : a >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(Math.round(v));
}
