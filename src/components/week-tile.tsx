import { Chevron } from "@/components/chevron";
import Link from "next/link";
import { Icon } from "@/app/(app)/overview-ui";

export type WeekTileDay = { key: string; name: string; posts: { id: string; format: string; status: string }[] };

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

/** The most days shown as cards; any more are counted in the last line. */
const SHOWN = 4;

/** The week, the next post and the way to make one, in a single pink magazine page (owner choice, 28 Dec 2026). */
export function WeekTile({ days, range, next }: { days: WeekTileDay[]; range: string; next?: { href: string; kind: string; title: string; meta: string } }) {
  const busy = days.filter((d) => d.posts.length > 0);
  const open = days.length - busy.length;
  const more = busy.length - SHOWN;
  const foot = [more > 0 && `${more} more ${more === 1 ? "day" : "days"} planned`, open > 0 && `${open} open ${open === 1 ? "day" : "days"}`].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col rounded-[28px] bg-blush p-6 text-ink sm:col-span-2 sm:p-7 lg:col-span-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-serif text-[2.6rem] font-medium leading-[0.95] text-white sm:text-[3rem]">
          This <em className="text-deepred">week</em>
        </h3>
        <span className="text-[14px] lining-nums">{range}</span>
      </div>

      <div className="mt-5">
        <p className="label text-deepred">{next?.kind ?? "Next post"}</p>
        {next ? (
          <Link href={next.href} className="mt-2 block font-next text-ink no-underline">
            <span className="line-clamp-3 text-[1.05rem] font-medium leading-[1.35]">{next.title}</span>
            <span className="mt-1.5 block text-[13px]">{next.meta}</span>
          </Link>
        ) : (
          <p className="mt-2 font-next text-[1.05rem] font-medium leading-[1.35] text-ink">
            Nothing scheduled yet.
          </p>
        )}
      </div>

      {busy.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-2">
          {busy.slice(0, SHOWN).map((d) => (
            <li key={d.key} className="min-w-0 rounded-[14px] bg-white px-3.5 py-2.5">
              <span className={`block text-[14px] font-bold leading-snug ${d.key === days[0].key ? "text-deepred" : "text-ink"}`}>{d.name}</span>
              <span className="block text-[13.5px] leading-snug text-charcoal [overflow-wrap:anywhere]">{daySummary(d.posts)}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6">
        <Link href="/create" className="inline-flex min-h-13 items-center gap-2 whitespace-nowrap rounded-[14px] bg-peachcream px-5 font-poster text-[1.45rem] uppercase leading-none text-hot no-underline transition-colors hover:bg-white hover:text-hot">
          <Icon name="plus" className="h-6 w-6 [stroke-width:3.5]" />
          Create a post
        </Link>
        <Link href="/planner" className="inline-flex min-h-11 items-center text-[14px] font-bold no-underline hover:underline">
          {foot || "Open the planner"} <Chevron />
        </Link>
      </div>
    </div>
  );
}
