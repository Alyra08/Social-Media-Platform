"use client";
import { useMemo, useState } from "react";
import { Chevron } from "@/components/chevron";
import type { Woman } from "@/lib/women";

/** Each field keeps one brand pair: the colour inside its own light tint, as in the brand pillars. */
const PAIRS = [
  { solid: "bg-signal", tint: "bg-redmist" },
  { solid: "bg-tangerine", tint: "bg-peach" },
  { solid: "bg-gold", tint: "bg-peachcream" },
  { solid: "bg-hot", tint: "bg-rosemist" },
  { solid: "bg-rose", tint: "bg-candy" },
  { solid: "bg-blush", tint: "bg-shell" },
];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function Directory({ women, fields, regions }: { women: Woman[]; fields: string[]; regions: string[] }) {
  const [field, setField] = useState("");
  const [region, setRegion] = useState("");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    return women.filter((w) => {
      const text = plain(`${w.name} ${w.country} ${w.region} ${w.field} ${w.known} ${w.about}`);
      return (!field || w.field === field) && (!region || w.region === region) && words.every((x) => text.includes(x));
    });
  }, [women, field, region, q]);

  return (
    <section aria-labelledby="all">
      <h2 id="all" className="text-[2rem] text-ink sm:text-[2.5rem]">
        Every <em>field</em>
      </h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <label className="text-[13px] font-semibold text-ink">
          Search
          <input className="input mt-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="A name, country or cause" />
        </label>
        <label className="text-[13px] font-semibold text-ink">
          Field
          <select className="select mt-1" value={field} onChange={(e) => setField(e.target.value)}>
            <option value="">All fields</option>
            {fields.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="text-[13px] font-semibold text-ink">
          Part of the world
          <select className="select mt-1" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">Everywhere</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>
      <p aria-live="polite" className="mt-3 text-[13px]">
        {shown.length === 0 ? "No one here yet. Try fewer words, or another field." : `${shown.length} ${shown.length === 1 ? "woman" : "women"}`}
      </p>
      <ul className="mt-5 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((w) => {
          const pair = PAIRS[fields.indexOf(w.field) % PAIRS.length];
          return (
            <li key={w.id} id={w.id} className="card scroll-mt-6 target:ring-2 target:ring-[rgb(235_65_123/0.4)]">
              <span aria-hidden className={`mb-4 flex h-7 w-14 items-end justify-center rounded-t-full ${pair.tint}`}>
                <span className={`h-3.5 w-7 rounded-t-full ${pair.solid}`} />
              </span>
              <h3 className="font-serif text-[1.5rem] font-medium leading-tight text-ink">{w.name}</h3>
              <p className="mt-1 text-[12.5px]">
                {w.country} · {w.field}
              </p>
              <p className="mt-3 text-[15px] text-ink">{w.known}.</p>
              <details className="group mt-3">
                <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-[14px] font-semibold text-deepred [&::-webkit-details-marker]:hidden">
                  All about her
                  <span aria-hidden className="transition-transform group-open:rotate-90">
                    <Chevron />
                  </span>
                </summary>
                <div className="space-y-3 pb-1 text-[14.5px]">
                  <p>{w.about}</p>
                  <p>
                    <strong className="text-ink">What makes her unique.</strong> {w.unique}
                  </p>
                  <p className="rounded-[10px] bg-shell px-4 py-3 text-ink">
                    <strong>What SBF can learn.</strong> {w.sbf}
                  </p>
                  {w.note && (
                    <p className="rounded-[10px] bg-peachcream px-4 py-3 text-ink">
                      <strong>Before you post.</strong> {w.note}
                    </p>
                  )}
                  <a href={w.source} target="_blank" rel="noreferrer" className="inline-block">
                    Read more about {w.name}
                  </a>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
