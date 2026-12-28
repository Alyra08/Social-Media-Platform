"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { reschedule } from "@/app/(app)/actions";
import { kindOf } from "@/lib/content-kinds";
import { PlatformIcon } from "./platform-icon";

/**
 * The social calendar (owner's three references, 28 Dec 2026): real designs fill their days, everything else is a soft colour
 * by content type, and the week view lays each post out with its platform, a status tag and a heart that fills once it's posted.
 */

export type CalItem = {
  id: string;
  date: string; // YYYY-MM-DD Brisbane
  time: string;
  platform: string;
  platformLabel: string;
  format: string;
  status: string;
  statusLabel: string;
  hook: string;
  caption: string;
  category: string;
  thumbId: string | null;
};

/** A suggestion from the strategy, for a day with nothing planned. */
export type CalIdea = { date: string; line: string; format: string; platform: string; href: string };

const TAG: Record<string, { label: string; cls: string }> = {
  saved: { label: "Draft", cls: "bg-white text-charcoal ring-1 ring-inset ring-blush" },
  published: { label: "Posted", cls: "bg-signal text-white" },
  scheduled: { label: "Scheduled", cls: "bg-ink text-white" },
  publishing: { label: "Posting", cls: "bg-ink text-white" },
  approved_for_publishing: { label: "Approved", cls: "bg-white text-ink ring-1 ring-inset ring-ink" },
  failed: { label: "Needs help", cls: "bg-signal text-white" },
  manual_required: { label: "By hand", cls: "bg-signal text-white" },
  archived: { label: "Archived", cls: "bg-white text-charcoal" },
};
const tagOf = (status: string) => TAG[status] ?? { label: "Review", cls: "bg-white text-deepred ring-1 ring-inset ring-blush" };

function Tag({ status }: { status: string }) {
  const t = status === "idea" ? { label: "Idea", cls: "border border-dashed border-deepred/60 bg-white text-deepred" } : tagOf(status);
  return <span className={`whitespace-nowrap rounded-[6px] px-1.5 py-px text-[10.5px] font-bold leading-[1.5] ${t.cls}`}>{t.label}</span>;
}

function Heart({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={on ? "Posted" : "Not posted yet"} className="h-[18px] w-[18px] text-signal" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
      <path d="M12 20C-1 11.500 3.500 4.500 8 4.500c2.200 0 4 1.700 4 3.700 0-2 1.800-3.700 4-3.700 4.500 0 9 7-4 15.500z" />
    </svg>
  );
}

const thumb = (id: string) => `/api/designs/${id}/image`;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function Calendar({ days, items, ideas = [], view, todayIso }: { days: { iso: string; label: string; inMonth: boolean }[]; items: CalItem[]; ideas?: CalIdea[]; view: string; todayIso: string }) {
  const [over, setOver] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const byDay = new Map<string, CalItem[]>();
  for (const i of items) byDay.set(i.date, [...(byDay.get(i.date) ?? []), i]);
  const ideaOn = (iso: string) => (byDay.has(iso) ? undefined : ideas.find((x) => x.date === iso));

  /** Drop a post on a day to move it there. */
  const dropOn = (iso: string) => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(iso);
    },
    onDragLeave: () => setOver(null),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      const id = e.dataTransfer.getData("text/plain");
      setOver(null);
      if (items.some((i) => i.id === id)) start(() => reschedule(id, iso));
    },
  });
  const drag = (i: CalItem) => ({
    draggable: !["published", "publishing"].includes(i.status),
    onDragStart: (e: React.DragEvent) => e.dataTransfer.setData("text/plain", i.id),
    title: `${i.time} ${i.platformLabel} · ${i.statusLabel}\n${i.caption}`,
  });
  const edge = (iso: string) => (over === iso ? "outline-2 outline-ink" : "");
  const hint = <p className="mt-3 text-[13.5px]">Drag a post to another day to move it. The time stays the same, and posted ones stay put.</p>;

  /* Week and day: one column (or row, on a phone) per day, with every post laid out in full. */
  if (view === "week" || view === "day") {
    return (
      <div aria-busy={pending}>
        <div className={`grid gap-px overflow-hidden rounded-[22px] bg-[rgb(188_0_7/0.2)] p-px ${view === "week" ? "md:grid-cols-7" : ""}`}>
          {days.map((d, n) => {
            const list = byDay.get(d.iso) ?? [];
            const idea = ideaOn(d.iso);
            const today = d.iso === todayIso;
            return (
              <section key={d.iso} aria-label={d.label} {...dropOn(d.iso)} className={`flex min-w-0 flex-col bg-white ${edge(d.iso)}`}>
                <h3 className={`flex items-baseline gap-2 px-3 py-2.5 font-sans text-[13px] font-bold md:flex-col md:items-center md:gap-0 ${today ? "bg-signal text-white" : "bg-shell text-ink"}`}>
                  {view === "week" && <span className="label">{WEEKDAYS[n]}</span>}
                  <span className="lining-nums">{d.label}</span>
                </h3>
                <ul className={`flex flex-1 flex-col gap-2 p-2 ${view === "week" ? "md:min-h-[17rem]" : "sm:grid sm:grid-cols-2 lg:grid-cols-3"}`}>
                  {list.map((i) => {
                    const k = kindOf(i.format, i.platform);
                    return (
                      <li key={i.id} {...drag(i)} className={`cursor-grab overflow-hidden rounded-[12px] ${k.tint}`}>
                        <Link href={`/content?post=${i.id}#${i.id}`} className="flex h-full items-center gap-3 p-2.5 text-ink no-underline md:flex-col md:gap-2 md:text-center">
                          {i.thumbId && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={thumb(i.thumbId)} alt="" className="h-16 w-14 shrink-0 rounded-[8px] object-cover md:aspect-[4/5] md:h-auto md:w-full" loading="lazy" />
                          )}
                          <span className="line-clamp-3 min-w-0 flex-1 text-[13px] font-medium leading-snug [overflow-wrap:anywhere]">{i.hook}</span>
                          <span className="flex shrink-0 flex-col items-center gap-1.5">
                            <span className="flex items-center gap-1.5 text-[11.5px] lining-nums">
                              <PlatformIcon platform={i.platform} className="h-[18px] w-[18px] text-deepred" />
                              <span className="sr-only">{i.platformLabel}</span>
                              {i.time}
                            </span>
                            <Tag status={i.status} />
                            <Heart on={i.status === "published"} />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                  {idea && (
                    <li className="rounded-[12px] border border-dashed border-deepred/40">
                      <Link href={idea.href} className="flex h-full items-center gap-3 p-2.5 text-ink no-underline hover:bg-shell md:flex-col md:gap-2 md:text-center">
                        <span className="min-w-0 flex-1 text-[13px] leading-snug">{idea.line}</span>
                        <span className="flex shrink-0 flex-col items-center gap-1.5">
                          <PlatformIcon platform={idea.platform} className="h-[18px] w-[18px] text-deepred" />
                          <Tag status="idea" />
                        </span>
                      </Link>
                    </li>
                  )}
                  {!list.length && !idea && (
                    <li className="flex flex-1 items-center justify-center py-1">
                      <Link href={`/create?day=${d.iso}#blank`} className="flex min-h-11 items-center px-3 text-[13px] font-bold no-underline hover:underline" aria-label={`Add a post on ${d.label}`}>
                        Add +
                      </Link>
                    </li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
        {hint}
      </div>
    );
  }

  /* Month and quarter: rounded tiles, filled by the design or by the content type's colour. */
  const quarter = view === "quarter";
  const agenda = [...items].sort((a, b) => a.date.localeCompare(b.date));
  const cap = 2;
  return (
    <div aria-busy={pending}>
      <div className="grid grid-cols-7 gap-1 sm:gap-2" aria-hidden>
        {WEEKDAYS.map((d) => (
          <p key={d} className="label pb-2 text-center text-[10px] text-deepred sm:text-[11.5px]">
            <span className="sm:hidden">{d[0]}</span>
            <span className="hidden sm:inline">{d}</span>
          </p>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((d) => {
          const list = byDay.get(d.iso) ?? [];
          const idea = quarter ? undefined : ideaOn(d.iso);
          const today = d.iso === todayIso;
          // A design gets the whole tile; the rest of a busy day sits behind "+ more".
          const n = quarter || list[0]?.thumbId ? 1 : cap;
          const number = (
            <span className={`absolute left-1 top-1 z-10 flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12px] font-bold lining-nums sm:left-1.5 sm:top-1.5 sm:text-[13px] ${today ? "bg-signal text-white" : list.length ? "bg-white text-ink" : "text-ink"}`}>{d.label}</span>
          );
          return (
            <div
              key={d.iso}
              {...dropOn(d.iso)}
              className={`group relative flex min-w-0 flex-col overflow-hidden rounded-[10px] bg-white ring-1 ring-inset ring-[rgb(188_0_7/0.2)] sm:rounded-[14px] ${quarter ? "min-h-12 sm:min-h-16" : "min-h-14 sm:min-h-[8.75rem]"} ${d.inMonth ? "" : "opacity-45"} ${edge(d.iso)}`}
            >
              {number}
              {list.slice(0, n).map((i, at) => {
                const k = kindOf(i.format, i.platform);
                return (
                  <Link key={i.id} href={`/content?post=${i.id}#${i.id}`} {...drag(i)} aria-label={`${d.label}, ${i.time}, ${i.platformLabel}, ${tagOf(i.status).label}: ${i.hook}`} className={`relative hidden flex-auto cursor-grab flex-col justify-end overflow-hidden p-1.5 text-ink no-underline sm:flex ${k.tint}`}>
                    {i.thumbId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb(i.thumbId)} alt="" className="absolute inset-0 h-full w-full object-cover object-left" loading="lazy" />
                    ) : (
                      !quarter && <span className={`mb-auto shrink-0 text-[12px] font-medium leading-[1.25] [overflow-wrap:anywhere] ${at === 0 ? "pt-7" : ""} ${list.length > 1 ? "line-clamp-2" : "line-clamp-4"}`}>{i.hook}</span>
                    )}
                    {!quarter && (
                      <span className="relative mt-1 flex items-center justify-between gap-1">
                        <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-white text-deepred">
                          <PlatformIcon platform={i.platform} className="h-3.5 w-3.5" />
                        </span>
                        <Tag status={i.status} />
                      </span>
                    )}
                  </Link>
                );
              })}
              {list.length > n && (
                <Link href={`/planner?view=day&date=${d.iso}`} className="hidden bg-white px-2 py-1 text-[11.5px] font-bold no-underline sm:block">
                  +{list.length - n} more
                </Link>
              )}
              {/* On a phone the tile is a colour or a picture, and a tap opens the day. */}
              {list.length > 0 && (
                <Link href={`/planner?view=day&date=${d.iso}`} aria-label={`${d.label}: ${list.length} ${list.length === 1 ? "post" : "posts"}`} className={`absolute inset-0 sm:hidden ${kindOf(list[0].format, list[0].platform).solid}`}>
                  {list[0].thumbId && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb(list[0].thumbId)} alt="" className="h-full w-full object-cover" loading="lazy" />
                  )}
                </Link>
              )}
              {idea && (
                <>
                  <Link href={idea.href} className="hidden flex-1 flex-col justify-between p-1.5 pt-9 text-ink no-underline hover:bg-shell sm:flex" aria-label={`${d.label}, idea: ${idea.line}`}>
                    <span className="line-clamp-4 text-[12px] leading-[1.25]">{idea.line}</span>
                    <span className="mt-1 flex justify-end">
                      <Tag status="idea" />
                    </span>
                  </Link>
                  <Link href={`/planner?view=day&date=${d.iso}`} aria-label={`${d.label}: one idea`} className="absolute inset-0 flex items-end justify-center pb-1.5 sm:hidden">
                    <span aria-hidden className="h-2 w-2 rounded-full border border-signal" />
                  </Link>
                </>
              )}
              {!list.length && !idea && !quarter && d.inMonth && d.iso >= todayIso && (
                <Link href={`/create?day=${d.iso}#blank`} aria-label={`Add a post on ${d.label}`} className="absolute inset-0 hidden items-center justify-center text-2xl text-deepred no-underline opacity-0 hover:opacity-100 focus-visible:opacity-100 sm:flex">
                  +
                </Link>
              )}
            </div>
          );
        })}
      </div>
      {!quarter && agenda.length > 0 && (
        <ul className="mt-5 space-y-2 sm:hidden">
          {agenda.map((i) => (
            <li key={i.id}>
              <Link href={`/content?post=${i.id}#${i.id}`} className={`flex items-center gap-3 rounded-[14px] p-3 text-ink no-underline ${kindOf(i.format, i.platform).tint}`}>
                <span className="w-6 text-center text-[16px] font-bold lining-nums">{Number(i.date.slice(8))}</span>
                <span className="line-clamp-2 min-w-0 flex-1 text-[14px] leading-snug">{i.hook}</span>
                <PlatformIcon platform={i.platform} className="h-[18px] w-[18px] text-deepred" />
                <Tag status={i.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="hidden sm:block">{hint}</div>
    </div>
  );
}
