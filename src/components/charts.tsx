"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { fmt, SERIES, type Fmt } from "@/lib/chart-format";
import { useSeen } from "./motion";
export { fmt, SERIES, type Fmt };

/*
 * Analytics charts. Rules (see the dataviz method): one axis, thin marks (bars <= 24px with a 4px rounded
 * data-end), 2px lines, hairline recessive grid, hover tooltips on every chart, a legend whenever there are
 * two or more series, text in ink tokens (never the series colour) and a table view under every chart.
 * Palette validated for colour-blind separation on white (dataviz validator, 6/6 checks pass).
 */
const GRID = "rgb(59 42 48 / 0.08)";
const MUTED = "#5E5857";

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

function Tip({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute z-10 min-w-[7rem] -translate-x-1/2 -translate-y-full rounded-[12px] bg-ink px-3 py-2 text-[12px] leading-tight text-white" style={{ left: x, top: y - 8 }} role="status">
      {children}
    </div>
  );
}

export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-[12.5px]">
      <summary className="cursor-pointer font-semibold text-deepred">Show as a table</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[rgb(59_42_48/0.24)]">
              {head.map((h) => (
                <th key={h} className="py-1 pr-3 font-semibold text-ink">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-[rgb(59_42_48/0.24)]">
                {r.map((c, j) => (
                  <td key={j} className="py-1 pr-3">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/* ───────────── Column chart (single series; the highlighted column is the current one) ───────────── */
export function Columns({ data, format = "int", height = 200, label, highlightLast = true }: { data: { label: string; value: number; note?: string }[]; format?: Fmt; height?: number; label: string; highlightLast?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const [ref, seen] = useSeen<HTMLDivElement>();
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const min = Math.min(0, ...data.map((d) => d.value));
  const span = max - min || 1;
  const W = 100;
  const band = W / data.length;
  const ticks = [0, 0.5, 1].map((t) => min + t * span);
  return (
    <div>
      <div className="relative flex gap-2" style={{ height }}>
        <div className="flex w-10 shrink-0 flex-col-reverse justify-between text-right text-[11px] text-charcoal" aria-hidden>
          {ticks.map((t, i) => (
            <span key={i}>{fmt(t, format)}</span>
          ))}
        </div>
        <div ref={ref} className="relative flex-1" role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${fmt(d.value, format)}`).join(", ")}`}>
          {ticks.map((t, i) => (
            <span key={i} aria-hidden className="absolute inset-x-0 h-px" style={{ bottom: `${((t - min) / span) * 100}%`, background: GRID }} />
          ))}
          <div className="absolute inset-0 flex items-end">
            {data.map((d, i) => {
              const h = (Math.abs(d.value) / span) * 100;
              const base = ((0 - min) / span) * 100;
              const on = highlightLast ? i === data.length - 1 : true;
              return (
                <div
                  key={i}
                  className="relative flex h-full items-end justify-center"
                  style={{ width: `${band}%` }}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  tabIndex={0}
                >
                  <span
                    className={`absolute w-[min(24px,60%)] ${seen ? "bar-rise" : ""}`}
                    style={{
                      animationDelay: `${i * 60}ms`,
                      bottom: d.value >= 0 ? `${base}%` : `${base - h}%`,
                      height: `${Math.max(h, d.value ? 1 : 0)}%`,
                      background: on ? `linear-gradient(to top, var(--coral), ${SERIES[0]})` : "rgb(188 0 7 / 0.2)",
                      borderRadius: d.value >= 0 ? "4px 4px 0 0" : "0 0 4px 4px",
                      opacity: hover === null || hover === i ? 1 : 0.6,
                    }}
                  />
                  {hover === i && (
                    <Tip x={0} y={0}>
                      <span className="block font-bold">{d.label}</span>
                      {fmt(d.value, format)}
                      {d.note ? ` · ${d.note}` : ""}
                    </Tip>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="ml-12 mt-1.5 flex text-[11.5px] text-charcoal" aria-hidden>
        {data.map((d, i) => (
          <span key={i} className="text-center" style={{ width: `${band}%` }}>
            {d.label}
          </span>
        ))}
      </div>
      <TableView head={["", label]} rows={data.map((d) => [d.label, fmt(d.value, format)])} />
    </div>
  );
}

/* ───────────── Line chart: this period vs the previous one (same unit, one axis) ───────────── */
export function TrendLine({ data, format = "int", height = 220, label, nowLabel = "This period", prevLabel = "Previous period" }: { data: { label: string; value: number; prev?: number }[]; format?: Fmt; height?: number; label: string; nowLabel?: string; prevLabel?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [ref, seen] = useSeen<SVGSVGElement>();
  const hasPrev = data.some((d) => (d.prev ?? 0) > 0);
  const max = niceMax(Math.max(...data.map((d) => Math.max(d.value, d.prev ?? 0)), 0));
  const fade = useId();
  const W = 600;
  const H = height;
  const x = (i: number) => (data.length > 1 ? (i / (data.length - 1)) * W : W / 2);
  const y = (v: number) => H - (v / max) * (H - 8) - 4;
  const path = (k: "value" | "prev") => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y((d[k] as number) ?? 0).toFixed(1)}`).join(" ");
  const area = `${path("value")} L${W},${H} L0,${H} Z`;
  const ticks = [0, max / 2, max];
  const every = Math.ceil(data.length / 6);
  return (
    <div>
      {hasPrev && (
        <div className="mb-2 flex flex-wrap gap-4 text-[12px] text-ink" aria-hidden>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full" style={{ background: SERIES[0] }} /> {nowLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: MUTED }} /> {prevLabel}
          </span>
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex w-10 shrink-0 flex-col-reverse justify-between text-right text-[11px] text-charcoal" style={{ height: H }} aria-hidden>
          {ticks.map((t, i) => (
            <span key={i}>{fmt(t, format)}</span>
          ))}
        </div>
        <div className="relative flex-1" onMouseLeave={() => setHover(null)}>
          <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`block w-full ${seen ? "line-draw" : ""}`} style={{ height: H }} role="img" aria-label={label}>
            {ticks.map((t, i) => (
              <line key={i} x1={0} x2={W} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            <defs>
              <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={SERIES[0]} stopOpacity={0.32} />
                <stop offset="1" stopColor="var(--poster-pink)" stopOpacity={0.08} />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${fade})`} />
            {hasPrev && <path d={path("prev")} fill="none" stroke={MUTED} strokeWidth={2} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />}
            <path d={path("value")} fill="none" stroke={SERIES[0]} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke="rgb(59 42 48 / 0.25)" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
          </svg>
          {/* Hover bands: wider than the line, one per point. */}
          <div className="absolute inset-0 flex">
            {data.map((d, i) => (
              <div key={i} className="h-full flex-1" onMouseEnter={() => setHover(i)} />
            ))}
          </div>
          {hover !== null && (
            <>
              <span className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${(x(hover) / W) * 100}%`, top: y(data[hover].value), background: SERIES[0] }} />
              <div className="pointer-events-none absolute" style={{ left: `${(x(hover) / W) * 100}%`, top: 0 }}>
                <Tip x={0} y={8}>
                  <span className="block font-bold">{data[hover].label}</span>
                  {nowLabel}: {fmt(data[hover].value, format)}
                  {hasPrev && (
                    <span className="block">
                      {prevLabel}: {fmt(data[hover].prev ?? 0, format)}
                    </span>
                  )}
                </Tip>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="ml-12 mt-1.5 flex justify-between text-[11.5px] text-charcoal" aria-hidden>
        {data.filter((_, i) => i % every === 0).map((d, i) => (
          <span key={i}>{d.label}</span>
        ))}
      </div>
      <TableView head={["Day", nowLabel, ...(hasPrev ? [prevLabel] : [])]} rows={data.map((d) => [d.label, fmt(d.value, format), ...(hasPrev ? [fmt(d.prev ?? 0, format)] : [])])} />
    </div>
  );
}

/* ───────────── Donut: one whole split into parts (with a legend and counts) ───────────── */
export function Donut({ parts, centre, label }: { parts: { label: string; value: number; color: string }[]; centre: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [ref, seen] = useSeen<SVGSVGElement>();
  const total = parts.reduce((a, p) => a + p.value, 0);
  const R = 42;
  const C = 2 * Math.PI * R;
  const GAP = total && parts.filter((p) => p.value).length > 1 ? 2.2 : 0;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative h-40 w-40 shrink-0">
        <svg ref={ref} viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}`}>
          <circle cx="50" cy="50" r={R} fill="none" stroke={GRID} strokeWidth="12" />
          {total > 0 &&
            parts.map((p, i) => {
              const len = (p.value / total) * C;
              const seg = (
                <circle
                  key={p.label}
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={hover === i ? 14 : 12}
                  strokeDasharray={`${Math.max(0, len - GAP)} ${C}`}
                  strokeDashoffset={-offset}
                  className={seen ? "ring-draw" : ""}
                  style={{ "--ring": `${C}` } as React.CSSProperties}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                />
              );
              offset += len;
              return p.value ? seg : null;
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {hover !== null && total ? (
            <>
              <span className="font-serif text-[1.8rem] font-medium leading-none text-ink lining-nums">{Math.round((parts[hover].value / total) * 100)}%</span>
              <span className="text-[11.5px] text-charcoal">{parts[hover].label}</span>
            </>
          ) : (
            <>
              <span className="font-serif text-[1.8rem] font-medium leading-none text-ink lining-nums">{centre}</span>
              <span className="text-[11.5px] text-charcoal">Total</span>
            </>
          )}
        </div>
      </div>
      <ul className="min-w-[10rem] flex-1 space-y-2.5 text-[13.5px]">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
            <span className="text-ink">{p.label}</span>
            <span className="ml-auto font-semibold text-ink lining-nums">{total ? Math.round((p.value / total) * 100) : 0}%</span>
            <span className="w-10 text-right text-charcoal lining-nums">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────── Heatmap: sequential, one hue light → dark ───────────── */
export function Heatmap({ rows, label, format = "pct" }: { rows: { label: string; cells: { label: string; value: number | null; n: number }[] }[]; label: string; format?: Fmt }) {
  const [hover, setHover] = useState<string | null>(null);
  const vals = rows.flatMap((r) => r.cells.map((c) => c.value ?? 0));
  const max = Math.max(...vals, 0) || 1;
  const cols = rows[0]?.cells.map((c) => c.label) ?? [];
  const shade = (v: number | null) => (v === null ? "rgb(59 42 48 / 0.04)" : `color-mix(in srgb, #EB417B ${Math.round(12 + (v / max) * 78)}%, white)`);
  return (
    <div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `2.5rem repeat(${cols.length}, minmax(0,1fr))` }} role="img" aria-label={label}>
        <span />
        {cols.map((c) => (
          <span key={c} className="pb-1 text-center text-[11px] text-charcoal">
            {c}
          </span>
        ))}
        {rows.map((r) => (
          <div key={r.label} className="contents">
            <span className="self-center text-[11.5px] text-charcoal">{r.label}</span>
            {r.cells.map((c) => {
              const k = `${r.label}-${c.label}`;
              return (
                <span key={k} className="relative h-8 rounded-[6px]" style={{ background: shade(c.value) }} onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)} tabIndex={0} onFocus={() => setHover(k)} onBlur={() => setHover(null)}>
                  {hover === k && (
                    <Tip x={0} y={0}>
                      <span className="block font-bold">
                        {r.label} {c.label}
                      </span>
                      {c.value === null ? "No posts yet" : `${fmt(c.value, format)} · ${c.n} ${c.n === 1 ? "post" : "posts"}`}
                    </Tip>
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11.5px] text-charcoal" aria-hidden>
        Lower
        <span className="flex h-2 w-24 overflow-hidden rounded-full">
          {[15, 35, 55, 75, 90].map((p) => (
            <span key={p} className="flex-1" style={{ background: `color-mix(in srgb, #EB417B ${p}%, white)` }} />
          ))}
        </span>
        Higher engagement rate
      </div>
    </div>
  );
}

/* ───────────── Live refresh: re-reads the latest synced numbers every minute ───────────── */
export function LiveRefresh({ seconds = 60, syncedAt }: { seconds?: number; syncedAt: string | null }) {
  const router = useRouter();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
        setTick((t) => t + 1);
      }
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  const label = useMemo(() => (syncedAt ? new Date(syncedAt).toLocaleString("en-AU", { timeZone: "Australia/Brisbane", hour: "numeric", minute: "2-digit", day: "numeric", month: "short" }) : null), [syncedAt]);
  return (
    <span className="inline-flex items-center gap-2 rounded-[10px] bg-white px-3 py-1.5 text-[12.5px] text-ink ring-1 ring-inset ring-[rgb(188_0_7/0.2)]" aria-live="polite" data-tick={tick}>
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-50" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-signal" />
      </span>
      Live · {label ? `last synced ${label}` : "not synced yet"}
    </span>
  );
}
