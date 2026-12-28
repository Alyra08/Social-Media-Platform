"use client";
import Link from "next/link";
import { useState } from "react";
import { Chevron } from "@/components/chevron";
import { CountUp, useSeen } from "@/components/motion";
import { CATEGORY_LABELS } from "@/lib/brand/brief";

type Props = {
  year: number;
  today: string;
  current: string;
  weeks: { start: string; posts: number; days: number[] }[];
  thisWeek: number;
  total: number;
  mix: { category: string; aim: number; now: number | null }[];
  lines: string[];
  target: number;
};

const COLOUR = ["--lipstick-red", "--fierce-pink", "--coral", "--vermilion", "--sunshine", "--poster-pink", "--poster-pink-deep"];
const card = "min-w-0 rounded-[22px] bg-white/75 p-3.5 ring-1 ring-inset ring-white sm:p-6";
const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "long" });

/** The year in one blended panel: this week's ring, the mix of subjects, one week at a time, and the brief's own lines. */
export function YearPanel(d: Props) {
  return (
    <div className="blend rounded-[28px] p-2.5 sm:p-7">
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Ring n={d.thisWeek} target={d.target} />
        <Mix mix={d.mix} total={d.total} />
        <Weeks weeks={d.weeks} current={d.current} today={d.today} year={d.year} total={d.total} />
      </div>
      <div className="mt-6 overflow-hidden px-1 pb-1">
        <p className="label text-center text-deepred">What SBF stands on</p>
        <p className="feel-ribbon mt-3 flex w-max gap-10 font-serif text-[0.9rem] font-medium italic text-ink sm:text-[1.05rem]">
          {d.lines.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </p>
      </div>
    </div>
  );
}

function Ring({ n, target }: { n: number; target: number }) {
  const [ref, seen] = useSeen<SVGSVGElement>();
  const C = 2 * Math.PI * 42;
  const part = Math.min(1, n / target);
  const left = target - n;
  return (
    <div className={`${card} flex flex-wrap items-center gap-5 sm:flex-nowrap`}>
      <div className="relative h-32 w-32 shrink-0">
        <svg ref={ref} viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
          <defs>
            <linearGradient id="ring-blend" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--sunshine)" />
              <stop offset="0.5" stopColor="var(--coral)" />
              <stop offset="1" stopColor="var(--lipstick-red)" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--poster-pink)" strokeOpacity="0.45" strokeWidth="9" />
          {part > 0 && <circle cx="50" cy="50" r="42" fill="none" stroke="url(#ring-blend)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${part * C} ${C}`} className={seen ? "ring-draw" : ""} style={{ "--ring": `${C}` } as React.CSSProperties} />}
        </svg>
        <p className="absolute inset-0 flex flex-col items-center justify-center">
          <CountUp value={n} className="font-serif text-[2.4rem] font-medium leading-none text-ink lining-nums" />
          <span className="text-[12.5px]">of {target}</span>
        </p>
      </div>
      <div>
        <h3 className="text-[1.5rem] font-medium leading-tight text-ink">This week</h3>
        <p className="mt-1 text-[14px] leading-snug">{left <= 0 ? "Your week is full. Anything more is extra." : n === 0 ? "Nothing has a day yet. One is a good start." : `${n} ${n === 1 ? "post has" : "posts have"} a day. ${left} to go, if you want ${left === 1 ? "it" : "them"}.`}</p>
        <Link href="/planner?view=week" className="mt-2 inline-flex min-h-11 items-center text-[14px] font-semibold">
          Open your week
        </Link>
      </div>
    </div>
  );
}

/** One petal pointing up from the centre, r long. */
const petal = (r: number) => `M0 0C${r * 0.42} ${-r * 0.35} ${r * 0.42} ${-r} 0 ${-r}C${-r * 0.42} ${-r} ${-r * 0.42} ${-r * 0.35} 0 0Z`;

/** SBF's flower, a petal for each subject. A pale petal is the aim, and it fills with colour as posts are planned. */
function Mix({ mix, total }: { mix: Props["mix"]; total: number }) {
  const [ref, seen] = useSeen<SVGSVGElement>();
  const [on, setOn] = useState<number | null>(null);
  const real = mix.some((m) => m.now !== null);
  const max = Math.max(...mix.map((m) => m.aim), 1);
  const size = (aim: number) => 24 + 23 * Math.sqrt(aim / max);
  return (
    <div className={`${card} grid grid-cols-1 items-center gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]`}>
      <svg ref={ref} viewBox="-50 -50 100 100" className={`flower mx-auto h-48 w-48 ${seen ? "is-seen" : ""}`} aria-hidden onMouseLeave={() => setOn(null)}>
        <defs>
          {mix.map((m, i) => (
            <linearGradient key={m.category} id={`petal-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-47">
              <stop offset="0.1" stopColor={`color-mix(in srgb, var(${COLOUR[i % COLOUR.length]}) 35%, white)`} />
              <stop offset="1" stopColor={`var(${COLOUR[i % COLOUR.length]})`} />
            </linearGradient>
          ))}
        </defs>
        {mix.map((m, i) => {
          const r = size(m.aim);
          const full = m.now === null ? 0 : Math.min(1, m.now / Math.max(1, m.aim));
          return (
            <g key={m.category} transform={`rotate(${(360 / mix.length) * i})`} onMouseEnter={() => setOn(i)} opacity={on === null || on === i ? 1 : 0.35} style={{ transition: "opacity 0.2s" }}>
              <g className="petal" style={{ "--wait": `${i * 0.09}s` } as React.CSSProperties}>
                <path d={petal(r)} fill={`color-mix(in srgb, var(${COLOUR[i % COLOUR.length]}) 26%, white)`} />
                {full > 0 && <path d={petal(r * Math.sqrt(full))} fill={`url(#petal-${i})`} className="petal-fill" style={{ "--wait": `${0.8 + i * 0.09}s` } as React.CSSProperties} />}
              </g>
            </g>
          );
        })}
        <circle r="9.5" fill="var(--sunshine)" />
        <text y="3.6" textAnchor="middle" fontSize="10" className="font-serif lining-nums" fontWeight="600" fill="var(--deep-ink)">
          {total}
        </text>
      </svg>
      <div>
        <h3 className="text-[1.5rem] font-medium leading-tight text-ink">What you&apos;re talking about</h3>
        <p className="mt-0.5 text-[13px]">Each petal fills as you plan posts on that subject.</p>
        <ul className="mt-2 text-[13px]">
          {mix.map((m, i) => (
            <li key={m.category} onMouseEnter={() => setOn(i)} onMouseLeave={() => setOn(null)} className={`flex items-center gap-2.5 rounded-[8px] px-1.5 py-[3px] ${on === i ? "bg-white" : ""}`}>
              <span aria-hidden className="dot-ring" style={{ "--dot": `var(${COLOUR[i % COLOUR.length]})` } as React.CSSProperties} />
              <span className="min-w-0 flex-1 leading-tight text-ink">{CATEGORY_LABELS[m.category] ?? m.category}</span>
              {real && <span className="font-semibold text-ink lining-nums">{m.now}%</span>}
              <span className="w-14 text-right lining-nums">aim {m.aim}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** One week at a time, with arrows to move through the year. */
function Weeks({ weeks, current, today, year, total }: { weeks: Props["weeks"]; current: string; today: string; year: number; total: number }) {
  const here = Math.max(0, weeks.findIndex((x) => x.start === current));
  const [at, setAt] = useState(here);
  const [way, setWay] = useState(1);
  const w = weeks[at];
  const go = (to: number) => {
    setWay(to > at ? 1 : -1);
    setAt(to);
  };
  const days = w.days.map((posts, i) => ({ posts, date: new Date(Date.parse(w.start) + i * 86400_000).toISOString().slice(0, 10) }));
  const arrow = "flex h-11 w-11 cursor-pointer items-center justify-center rounded-[14px] text-deepred ring-[1.5px] ring-inset ring-signal transition-colors hover:bg-signal hover:text-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-deepred";
  return (
    <div className={`${card} lg:col-span-2`}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h3 className="text-[1.5rem] font-medium leading-tight text-ink">
            <span className="lining-nums">{year}</span>, week by week
          </h3>
          <p aria-live="polite" className="mt-0.5 text-[13.5px]">
            {at === here ? "This week" : `Week ${at + 1} of ${weeks.length}`}, {nice(w.start)} to {nice(days[6].date)}. {w.posts} {w.posts === 1 ? "post" : "posts"}, {total} in the year so far.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {at !== here && (
            <button type="button" onClick={() => go(here)} className="min-h-11 cursor-pointer px-2 text-[13.5px] font-semibold text-ink underline underline-offset-4">
              This week
            </button>
          )}
          <button type="button" aria-label="The week before" disabled={at === 0} onClick={() => go(at - 1)} className={arrow}>
            <Chevron to="left" />
          </button>
          <button type="button" aria-label="The week after" disabled={at === weeks.length - 1} onClick={() => go(at + 1)} className={arrow}>
            <Chevron />
          </button>
        </div>
      </div>
      <ol key={w.start} className="week-in mt-4 grid grid-cols-7 gap-1 sm:gap-2.5" style={{ "--way": way } as React.CSSProperties}>
        {days.map((d) => {
          const now = d.date === today;
          const label = new Date(`${d.date}T00:00:00Z`);
          return (
            <li key={d.date}>
              <Link
                href={`/planner?view=week&date=${d.date}`}
                aria-label={`${nice(d.date)}: ${d.posts ? `${d.posts} ${d.posts === 1 ? "post" : "posts"}` : "nothing planned"}`}
                aria-current={now ? "date" : undefined}
                className={`flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-[10px] sm:rounded-[14px] no-underline ring-1 ring-inset transition-colors ${now ? "bg-signal text-white ring-signal" : "bg-white text-ink ring-blush hover:bg-shell"}`}
              >
                <span className="text-[11px] sm:text-[12px]">{label.toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "short" })}</span>
                <span className="font-serif text-[1.25rem] font-medium leading-none lining-nums sm:text-[1.8rem]">{label.getUTCDate()}</span>
                <span aria-hidden className="flex h-2 gap-1">
                  {Array.from({ length: Math.min(4, d.posts) }, (_, i) => (
                    <span key={i} className={`h-2 w-2 rounded-full ${now ? "bg-white" : "bg-signal"}`} />
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
