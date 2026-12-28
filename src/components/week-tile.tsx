import { Chevron } from "@/components/chevron";
import { PlatformMark } from "@/components/ui";
import Link from "next/link";
import { Icon } from "@/app/(app)/overview-ui";

export type WeekTileDay = { key: string; name: string; date: string; posts: { id: string; format: string; status: string }[] };

/** "Carousel", "Reel, posted" or "2 Reels": what a day holds, in as few words as possible. */
export function daySummary(posts: { format: string; status: string }[]): string {
  const groups = new Map<string, number>();
  for (const p of posts) {
    const raw = p.format.replace(/[_-]+/g, " ").trim() || "post";
    const name = raw.charAt(0).toUpperCase() + raw.slice(1);
    groups.set(name, (groups.get(name) ?? 0) + 1);
  }
  const parts = [...groups].map(([name, n]) => (n > 1 ? `${n} ${name.toLowerCase().endsWith("s") ? name : name.endsWith("y") ? `${name.slice(0, -1)}ies` : `${name}s`}` : name));
  return parts.join(", ") + (posts.length > 0 && posts.every((p) => p.status === "published") ? ", posted" : "");
}

/** Seven days in a row, the next post and the way to make one (owner's choice of six, 28 Dec 2026). */
export function WeekTile({ days, next }: { days: WeekTileDay[]; next?: { href: string; kind: string; title: string; meta: string; platform?: string } }) {
  const drafts = (d: WeekTileDay) => d.posts.length > 0 && d.posts.every((p) => p.status === "saved");
  const open = days.filter((d) => d.posts.length === 0).length;
  const anyPlanned = days.some((d) => d.posts.length > 0 && !drafts(d));
  const anyDraft = days.some(drafts);
  return (
    <div className="flex flex-col rounded-[28px] bg-blush p-6 text-ink sm:col-span-2 sm:p-7 lg:col-span-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h3 className="font-serif text-[2.6rem] font-medium leading-[0.95] text-white sm:text-[3rem]">
          This <em className="text-deepred">week</em>
        </h3>
        <Link href="/planner" className="relative inline-flex min-h-8 items-center gap-0.5 whitespace-nowrap rounded-[10px] border-[1.5px] border-deepred pl-2.5 pr-1.5 after:absolute after:-inset-1.5 after:content-[''] text-[14px] font-semibold text-deepred no-underline transition-colors hover:bg-deepred hover:text-white">
          {open > 0 ? `${open} open ${open === 1 ? "day" : "days"}` : "Open the planner"} <Chevron />
        </Link>
      </div>

      <ol className="mt-4 grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const has = d.posts.length > 0;
          const mark = i === 0 ? "border-blush bg-blush" : "border-signal bg-signal";
          const held = has ? `${daySummary(d.posts)}${drafts(d) ? ", saved draft" : ""}` : "nothing planned. Create a post";
          return (
            <li key={d.key}>
              <Link
                href={has ? "/planner" : "/create"}
                aria-label={`${d.name} ${d.date}: ${held}`}
                className={`relative flex min-h-12 items-center justify-center rounded-[8px] text-[15px] font-bold leading-none lining-nums no-underline transition-colors ${i === 0 ? "bg-signal text-white hover:bg-ink hover:text-white" : "bg-white text-ink hover:bg-shell"}`}
              >
                {d.date}
                {has && <span aria-hidden className={`absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full border ${drafts(d) ? mark.split(" ")[0] : mark}`} />}
              </Link>
            </li>
          );
        })}
      </ol>
      {(anyPlanned || anyDraft) && (
        <p aria-hidden className="mt-2.5 flex flex-wrap gap-x-4 text-[13px]">
          {anyPlanned && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" /> Planned
            </span>
          )}
          {anyDraft && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full border border-signal" /> Saved draft
            </span>
          )}
        </p>
      )}

      <div className="mt-6">
        <p className="label text-deepred">{next?.kind ?? "Next post"}</p>
        {next ? (
          <Link href={next.href} className="mt-2 block font-next text-ink no-underline">
            <span className="line-clamp-3 text-[1.05rem] font-medium leading-[1.35]">{next.title}</span>
            <span className="mt-1.5 block text-[13px]">
              {next.platform && <PlatformMark platform={next.platform} className="mr-1.5" />}
              {next.meta}
            </span>
          </Link>
        ) : (
          <p className="mt-2 font-next text-[1.05rem] font-medium leading-[1.35] text-ink">Nothing scheduled yet.</p>
        )}
      </div>

      <div className="mt-auto pt-6">
        <Link href="/create" className="inline-flex min-h-13 items-center gap-2 whitespace-nowrap rounded-[14px] bg-signal px-5 font-poster text-[1.45rem] uppercase leading-none text-white no-underline transition-colors hover:bg-ink hover:text-white">
          <Icon name="plus" className="h-6 w-6 [stroke-width:3.5]" />
          Create a post
        </Link>
      </div>
    </div>
  );
}
