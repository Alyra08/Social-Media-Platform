"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/(app)/overview-ui";
import { Chevron } from "@/components/chevron";
import { CountUp, useSeen } from "@/components/motion";
import { CATEGORY_LABELS } from "@/lib/brand/brief";

type Props = {
  year: number;
  today: string;
  current: string;
  weeks: { start: string; posts: number; days: number[] }[];
  thisWeek: number;
  names: { id: string; title: string; date: string }[];
  total: number;
  mix: { category: string; aim: number; now: number | null }[];
  target: number;
};

const COLOUR = ["--lipstick-red", "--fierce-pink", "--coral", "--vermilion", "--sunshine", "--poster-pink", "--poster-pink-deep"];
const card = "min-w-0 rounded-[22px] bg-white/75 p-3.5 ring-1 ring-inset ring-white sm:p-6";
const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "long" });

/** The year in one blended panel: this week's ring, the mix of subjects, one week at a time and the way to start a post. */
export function YearPanel(d: Props) {
  return (
    <div className="blend rounded-[28px] p-2.5 sm:p-7">
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
        <Ring n={d.thisWeek} names={d.names} target={d.target} />
        <Mix mix={d.mix} total={d.total} />
        <Weeks weeks={d.weeks} current={d.current} today={d.today} year={d.year} total={d.total} />
      </div>
      <p className="pb-2.5 pt-5 text-center sm:pb-0 sm:pt-7">
          <Link href="/create" className="inline-flex min-h-13 items-center gap-2 whitespace-nowrap rounded-[14px] bg-signal px-5 font-poster text-[1.45rem] uppercase leading-none text-white no-underline transition-colors hover:bg-ink hover:text-white">
            <Icon name="plus" className="h-6 w-6 [stroke-width:3.5]" />
            Create a post
          </Link>
        </p>
    </div>
  );
}

function Ring({ n, names, target }: { n: number; names: Props["names"]; target: number }) {
  const [ref, seen] = useSeen<SVGSVGElement>();
  const C = 2 * Math.PI * 42;
  const part = Math.min(1, n / target);
  return (
    <div className={`min-w-0 rounded-[22px] bg-signal p-5 text-white sm:p-6 flex flex-wrap items-center gap-5 sm:flex-nowrap lg:flex-col lg:justify-center lg:text-center`}>
      <div className="relative h-32 w-32 shrink-0">
        <svg ref={ref} viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
          <defs>
            <linearGradient id="ring-blend" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--sunshine)" />
              <stop offset="0.5" stopColor="var(--coral)" />
              <stop offset="1" stopColor="var(--poster-pink)" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill="none" stroke="white" strokeOpacity="0.2" strokeWidth="9" />
          {part > 0 && <circle cx="50" cy="50" r="42" fill="none" stroke="url(#ring-blend)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${part * C} ${C}`} className={seen ? "ring-draw" : ""} style={{ "--ring": `${C}` } as React.CSSProperties} />}
        </svg>
        <p className="absolute inset-0 flex flex-col items-center justify-center">
          <CountUp value={n} className="font-poster text-[2.8rem] leading-none text-blush lining-nums" />
          <span className="text-[12.5px] text-white">of {target}</span>
        </p>
      </div>
      <div className="min-w-0 flex-1 lg:w-full lg:flex-none">
        <h3 className="text-[1.5rem] font-medium leading-tight text-white">This week</h3>
        {names.length === 0 && <p className="mt-1 text-[14px] leading-snug">Nothing has a day yet. One is a good start.</p>}
        <ul className="mt-2 divide-y divide-white/20 text-[13.5px]">
          {names.slice(0, 5).map((p) => (
            <li key={p.id}>
              <Link href={`/create/${p.id}`} className="block py-2 leading-snug text-white no-underline hover:text-blush">
                <span className="line-clamp-3">{p.title}</span>
                <span className="mt-1 inline-block rounded-[8px] bg-white/5 px-2 py-0.5 text-[12px] text-white">{new Date(`${p.date}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "long" })}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-right">
          <Link href="/planner?view=week" className="relative inline-flex min-h-8 items-center rounded-[10px] px-2.5 text-[13.5px] after:absolute after:-inset-1.5 font-semibold text-white! no-underline ring-1 ring-inset ring-white transition-colors hover:bg-white hover:text-deepred!">
            Open your week
          </Link>
        </p>
      </div>
    </div>
  );
}

/** The mix of subjects as one gradient circle. The pale colour is the aim, and it brightens as posts are planned. */
function Mix({ mix, total }: { mix: Props["mix"]; total: number }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const [on, setOn] = useState<number | null>(null);
  const real = mix.some((m) => m.now !== null);
  // Each subject takes its share of the circle. The colours melt into each other, pale until posts are planned.
  const sum = mix.reduce((a, m) => a + m.aim, 0) || 1;
  const parts = mix.map((m, i) => {
    const from = (mix.slice(0, i).reduce((a, x) => a + x.aim, 0) / sum) * 100;
    const wide = (m.aim / sum) * 100;
    return { mid: from + wide / 2, full: on === null ? Math.min(1, (m.now ?? 0) / Math.max(1, m.aim)) : on === i ? 1 : 0 };
  });
  // One colour stop in the middle of each share, mixed with white, so both the hue and the brightness fade into the next subject.
  const last = mix.length - 1;
  const blend = (lift: boolean) => {
    const stop = (i: number) => `color-mix(in oklab, var(${COLOUR[i % COLOUR.length]}) ${Math.round(30 + (lift ? 60 * parts[i].full : 0))}%, white)`;
    return `conic-gradient(in oklab, ${stop(last)} ${parts[last].mid - 100}%, ${parts.map((p, i) => `${stop(i)} ${p.mid}%`).join(", ")}, ${stop(0)} ${parts[0].mid + 100}%)`;
  };
  const hole = "radial-gradient(closest-side, transparent 58%, black 59%)";
  return (
    <div className={`${card} grid grid-cols-1 items-center gap-5 sm:grid-cols-[10rem_minmax(0,1fr)]`}>
      <div ref={ref} aria-hidden className="relative mx-auto h-40 w-40">
        <div className="absolute inset-0 rounded-full" style={{ maskImage: hole }}>
          <div className="absolute inset-0" style={{ backgroundImage: blend(false) }} />
          <div className={`absolute inset-0 transition-opacity duration-1000 ${seen ? "opacity-100" : "opacity-0"}`} style={{ backgroundImage: blend(true) }} />
        </div>
        <p className="absolute inset-[24%] flex flex-col items-center justify-center rounded-full bg-white">
          <span className="font-poster text-[2.8rem] leading-none text-deepred lining-nums">{total}</span>
          <span className="text-[12.5px]">{total === 1 ? "post" : "posts"}</span>
        </p>
      </div>
      <div>
        <h3 className="text-[1.5rem] font-medium leading-tight text-ink">What you&apos;re <em className="text-deepred">talking about</em></h3>
        <p className="mt-0.5 text-[13px]">Each colour brightens as you plan posts on that subject.</p>
        <ul className="mt-3 divide-y divide-charcoal/15 text-[13px]">
          {mix.map((m, i) => (
            <li key={m.category} onMouseEnter={() => setOn(i)} onMouseLeave={() => setOn(null)} className={`flex items-center gap-2.5 px-1.5 py-2 ${on === i ? "bg-white" : ""}`}>
              <span aria-hidden className="dot-ring" style={{ "--dot": `var(${COLOUR[i % COLOUR.length]})` } as React.CSSProperties} />
              <span className="min-w-0 flex-1 leading-tight text-ink">{CATEGORY_LABELS[m.category] ?? m.category}</span>
              {real && <span className="w-10 shrink-0 text-right font-semibold text-ink lining-nums">{m.now}%</span>}
              <span className="w-14 shrink-0 text-right lining-nums">aim {m.aim}%</span>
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
  // Half size at the owner's request; the space around each one still takes the tap.
  const arrow = "relative flex h-5.5 w-5.5 cursor-pointer items-center justify-center rounded-[7px] text-deepred ring-1 after:absolute after:-inset-x-1.5 after:-inset-y-2.5 [&_svg]:h-3 [&_svg]:w-3 ring-inset ring-signal transition-colors hover:bg-signal hover:text-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-deepred";
  return (
    <div className={`${card} lg:col-span-2`}>
      <div>
        <h3 className="text-[1.5rem] font-medium leading-tight text-ink">
          <span className="text-deepred lining-nums">{year}</span>, week by week
        </h3>
        <p aria-live="polite" className="mt-0.5 text-[13.5px]">
          {at === here ? "This week" : `Week ${at + 1} of ${weeks.length}`}, {nice(w.start)} to {nice(days[6].date)}. {w.posts} {w.posts === 1 ? "post" : "posts"}, {total} in the year so far.
        </p>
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
                className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-[10px] sm:rounded-[14px] no-underline ring-1 ring-inset transition-colors ${now ? "bg-signal text-white ring-signal" : "bg-white text-ink ring-blush hover:bg-shell"}`}
              >
                <span className="text-[11px] sm:text-[12px]">{label.toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "short" })}</span>
                <span className="font-serif text-[1.25rem] font-medium leading-none lining-nums sm:text-[1.8rem]">{label.getUTCDate()}</span>
                <span aria-hidden className="mt-0.5 flex h-2 gap-2">
                  {Array.from({ length: Math.min(4, d.posts) }, (_, i) => (
                    <span key={i} className={`h-2 w-2 rounded-full ring-[3px] ${now ? "bg-white ring-white/30" : "bg-signal ring-signal/20"}`} />
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="relative mt-3 flex min-h-11 items-center justify-center gap-3">
        {at !== here && (
          <button type="button" onClick={() => go(here)} className="absolute right-0 min-h-11 cursor-pointer px-2 text-[13.5px] font-semibold text-ink underline underline-offset-4">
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
  );
}
