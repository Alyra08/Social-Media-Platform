"use client";
import { useState } from "react";
import { TrendLine } from "@/components/charts";
import { fmt, type Fmt } from "@/lib/chart-format";
import type { Kpi } from "@/lib/analytics-dashboard";

/** Change against the previous period. Cost metrics pass goodWhenDown so a fall reads as good. */
export function Change({ now, prev, format, goodWhenDown, quiet }: { now: number; prev: number | null | undefined; format: Fmt; goodWhenDown?: boolean; quiet?: boolean }) {
  if (!prev) return <span className="text-[12px] text-charcoal">No earlier period</span>;
  const change = format === "pct" ? now - prev : (now - prev) / Math.abs(prev);
  const up = change >= 0;
  const good = goodWhenDown ? !up : up;
  const text = format === "pct" ? `${Math.abs(change * 100).toFixed(1)} pts` : `${Math.abs(change * 100).toFixed(1)}%`;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11.5px] font-bold lining-nums tabular-nums ${quiet ? (good ? "bg-ink/6 text-ink" : "bg-signal/8 text-signal") : good ? "bg-ink text-white" : "bg-signal text-white"}`}>
      <svg viewBox="0 0 10 10" className={`h-2 w-2 ${up ? "" : "rotate-180"}`} aria-hidden>
        <path d="M5 1 9 8H1z" fill="currentColor" />
      </svg>
      <span className="sr-only">{up ? "Up" : "Down"}</span>
      {text}
    </span>
  );
}

/** The hero: every headline number is a tab; the chart below follows the one selected. */
export function Explorer({ kpis, series, days }: { kpis: Kpi[]; series: Record<string, { label: string; value: number; prev: number }[]>; days: number }) {
  const [sel, setSel] = useState(kpis.find((k) => k.key === "reach")?.key ?? kpis[0]?.key);
  const k = kpis.find((x) => x.key === sel) ?? kpis[0];
  return (
    <section aria-label="Headline numbers" className="overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgb(42_26_29/0.04),0_18px_40px_-24px_rgb(158_9_98/0.28)] ring-1 ring-inset ring-[rgb(158_9_98/0.08)]">
      <div role="tablist" aria-label="Choose a number to chart" className="grid grid-cols-2 gap-px bg-[rgb(42_26_29/0.07)] md:grid-cols-4">
        {kpis.map((x) => {
          const on = x.key === sel;
          return (
            <button
              key={x.key}
              role="tab"
              aria-selected={on}
              onClick={() => setSel(x.key)}
              title={x.hint}
              className={`group relative flex min-w-0 flex-col items-start gap-2 px-5 py-5 text-left transition-colors sm:px-6 ${on ? "bg-shell" : "bg-white hover:bg-shell/60"}`}
            >
              <span aria-hidden className={`absolute inset-x-0 top-0 h-[3px] transition-colors ${on ? "bg-signal" : "bg-transparent group-hover:bg-hot/25"}`} />
              <span className={`text-[12.5px] font-semibold ${on ? "text-deepred" : "text-charcoal"}`}>{x.label}</span>
              <span className="text-[1.6rem] font-bold leading-none tracking-[-0.01em] text-ink lining-nums tabular-nums sm:text-[1.9rem]">{fmt(x.value, x.format)}</span>
              <Change now={x.value} prev={x.prev} format={x.format} quiet={!on} />
            </button>
          );
        })}
      </div>
      {k && (
        <div className="p-5 sm:p-7" role="tabpanel" aria-label={k.label}>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-serif text-[1.55rem] font-medium leading-tight text-ink">
              {k.label} <em className="text-deepred">each day</em>
            </p>
            <p className="text-[12.5px] text-charcoal">{k.hint}</p>
          </div>
          <TrendLine data={series[k.key] ?? []} format={k.format} height={280} label={`${k.label} each day`} nowLabel={`Last ${days} days`} prevLabel={`The ${days} days before`} />
        </div>
      )}
    </section>
  );
}
