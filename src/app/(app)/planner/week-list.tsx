import Link from "next/link";
import type { CalIdea, CalItem } from "@/components/calendar";
import { PlatformMark } from "@/components/ui";
import { PlatformIcon } from "@/components/platform-icon";
import { kindOf } from "@/lib/content-kinds";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** The week as a list: the date, a small picture, the headline, the time and where it's up to. Nothing here posts without the owner's approval. */
export function WeekList({ days, items, ideas, todayIso }: { days: { iso: string }[]; items: CalItem[]; ideas: CalIdea[]; todayIso: string }) {
  return (
    <ol className="divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
      {days.map((d, n) => {
        const list = items.filter((i) => i.date === d.iso);
        const idea = list.length ? undefined : ideas.find((i) => i.date === d.iso);
        const today = d.iso === todayIso;
        return (
          <li key={d.iso} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
            <p className={`text-[14px] ${today ? "font-bold text-deepred" : ""}`}>
              {DAYS[n]}
              <span className={`block font-serif text-[1.9rem] font-medium leading-none lining-nums ${today ? "text-deepred" : "text-ink"}`}>{Number(d.iso.slice(8))}</span>
              {today && <span className="sr-only">Today</span>}
            </p>
            {list.length ? (
              <ul className="space-y-3">
                {list.map((i) => (
                  <li key={i.id}>
                    <Link href={`/content?post=${i.id}#${i.id}`} className="group flex items-center gap-4 text-ink no-underline">
                      <span className={`flex h-[72px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] ${kindOf(i.format, i.platform).tint}`}>
                        {i.thumbId ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/api/designs/${i.thumbId}/image`} alt="" className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <PlatformIcon platform={i.platform} className="h-5 w-5 text-deepred" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 font-serif text-[1.3rem] font-medium leading-snug group-hover:text-deepred">{i.hook}</span>
                        <span className="mt-0.5 block text-[14px] text-charcoal lining-nums">
                          <PlatformMark platform={i.platform} className="mr-1.5" />
                          {i.time}
                          <span className="sm:hidden"> · {i.statusLabel}</span>
                        </span>
                      </span>
                      <span className={`hidden shrink-0 sm:inline-flex pill ${["failed", "manual_required"].includes(i.status) ? "pill-red" : i.status === "published" ? "pill-ok" : ""}`}>{i.statusLabel}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : idea ? (
              <Link href={idea.href} className="group flex min-h-[72px] items-center gap-4 text-charcoal no-underline">
                <span className="hidden h-[72px] w-[58px] shrink-0 rounded-[8px] border border-dashed border-deepred/40 sm:block" />
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-[1.3rem] font-medium leading-snug group-hover:text-deepred">{idea.line}</span>
                  <span className="text-[14px]">A suggestion · {idea.format}</span>
                </span>
              </Link>
            ) : (
              <p className="flex min-h-11 items-center text-[14.5px]">Nothing planned</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
