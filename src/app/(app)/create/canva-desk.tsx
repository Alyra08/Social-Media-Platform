import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { CopyButton } from "@/components/copy-button";
import { getDb } from "@/db";
import { colours } from "@/lib/brand/tokens";
import { type CanvaListItem, canvaStatus, listCanvaDesigns } from "@/lib/canva";
import { SIZE_OPTIONS, sizeName } from "@/lib/design/presets";
import { connectCanvaAction } from "../keys-actions";
import { canvaDropAction, canvaUseAction } from "./actions";

/** Canva's own starting pages, opened and checked on 28 December 2026. */
const STARTS = [
  { label: "Instagram post", hint: "1080 by 1350", href: "https://www.canva.com/create/instagram-posts/" },
  { label: "Story", hint: "1080 by 1920", href: "https://www.canva.com/create/instagram-stories/" },
  { label: "Reel", hint: "1080 by 1920", href: "https://www.canva.com/create/reels/" },
];
const PALETTE = [
  ["Lipstick Red", colours.signal],
  ["Poster Pink", colours.blush],
  ["Fierce Pink", colours.hot],
  ["Coral", colours.rose],
  ["Vermilion", colours.tangerine],
  ["Sunshine", colours.sunshine],
  ["Deep Ink", colours.deepInk],
] as const;
const LIGHT = new Set<string>(["Poster Pink", "Coral", "Sunshine"]);

/** Canva does the designing. The studio does the words, the checks, the calendar and the posting. */
export async function CanvaDesk({ day }: { day?: string }) {
  const db = await getDb();
  const canva = await canvaStatus(db);
  let items: CanvaListItem[] = [];
  let problem = "";
  if (canva.connected) {
    try {
      items = (await listCanvaDesigns(db)).items.slice(0, 8);
    } catch (e) {
      problem = e instanceof Error ? e.message : String(e);
    }
  }
  return (
    <div className="space-y-12">
      <section aria-labelledby="canva-title" className="feature rounded-[28px] p-5 sm:p-8">
        <h2 id="canva-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
          Design in Canva, finish <em>here</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Canva does the artwork. The studio does the caption, the brand check, your approval and the calendar. This works today, with no setup.</p>
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-[22px] bg-white p-5 sm:p-6">
            <h3 className="text-[1.6rem] font-medium leading-tight text-ink">Make it in Canva</h3>
            <ul className="mt-4 grid gap-2 sm:grid-cols-3">
              {STARTS.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noreferrer noopener" className="block rounded-[14px] bg-shell p-3.5 text-ink no-underline ring-1 ring-inset ring-[rgb(188_0_7/0.2)] hover:bg-rosemist">
                    <span className="flex items-center gap-1.5 text-[14.5px] font-semibold">
                      {s.label} <Chevron newTab />
                    </span>
                    <span className="text-[12.5px] text-charcoal">{s.hint}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[14.5px] font-semibold text-ink">Your colours. Press one to copy it, then paste it into Canva.</p>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PALETTE.map(([name, hex]) => (
                <li key={hex} className="overflow-hidden rounded-[10px]" style={{ background: hex }}>
                  <CopyButton text={hex} className={`min-h-14 w-full cursor-pointer px-2 text-[12.5px] font-semibold ${LIGHT.has(name) ? "text-ink" : "text-white"}`}>
                    {name}
                  </CopyButton>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[14px]">
              <strong className="text-ink">Your fonts.</strong> Cormorant Garamond for headings, Nunito Sans for the rest. Search for each name in Canva&apos;s font list.
            </p>
          </div>
          <form action={canvaDropAction} className="space-y-4 rounded-[22px] bg-white p-5 sm:p-6">
            <h3 className="text-[1.6rem] font-medium leading-tight text-ink">Bring it back</h3>
            <p className="text-[14.5px]">In Canva choose Share, then Download, then PNG. Add it here and it becomes a draft post.</p>
            <label className="block text-[14.5px] font-semibold text-ink">
              The picture
              <input type="file" name="file" required accept="image/png,image/jpeg" className="input mt-1 !h-auto py-2" />
            </label>
            <label className="block text-[14.5px] font-semibold text-ink">
              The first line of the post
              <input name="title" required maxLength={140} className="input mt-1" placeholder="We saved you a seat." />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[14.5px] font-semibold text-ink">
                Where it&apos;s going
                <select name="size" className="select mt-1">
                  {SIZE_OPTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {sizeName(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[14.5px] font-semibold text-ink">
                Day, if you know it
                <input type="date" name="day" defaultValue={day} className="input mt-1" />
              </label>
            </div>
            <button className="btn btn-primary">Make the draft</button>
            <p className="text-[13px]">For a carousel, bring the first page here and add the other pages when you post. For a Reel, keep the video on your phone and bring its cover here.</p>
          </form>
        </div>
      </section>

      <section aria-labelledby="linked-title">
        <h2 id="linked-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
          Straight from your <em>Canva</em>
        </h2>
        {canva.connected ? (
          <>
            <p className="mt-2 text-[15px]">Your latest designs{canva.name ? `, from ${canva.name}` : ""}. Use one and its first page becomes a draft post.</p>
            {problem && (
              <p role="alert" className="mt-4 rounded-[14px] bg-redmist p-4 text-[14.5px] font-semibold text-ink">
                {problem}
              </p>
            )}
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-4">
              {items.map((c) => (
                <li key={c.id}>
                  <span className="flex aspect-square items-center justify-center overflow-hidden rounded-[18px] bg-shell p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.thumbnail ? <img src={c.thumbnail} alt="" className="max-h-full max-w-full rounded-[8px] object-contain" loading="lazy" referrerPolicy="no-referrer" /> : <span className="text-[13px]">No preview</span>}
                  </span>
                  <span className="mt-2 line-clamp-2 block text-[14px] font-semibold leading-snug text-ink">{c.title}</span>
                  <form action={canvaUseAction} className="mt-2">
                    <input type="hidden" name="canvaId" value={c.id} />
                    <input type="hidden" name="title" value={c.title} />
                    <input type="hidden" name="editUrl" value={c.editUrl ?? ""} />
                    <button className="btn btn-sm">Use it</button>
                  </form>
                </li>
              ))}
            </ul>
            <Link href="/library?tab=canva" className="btn mt-6">
              All your Canva designs <Chevron />
            </Link>
          </>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-5 rounded-[22px] bg-peachcream p-5 sm:p-6">
            <p className="max-w-2xl text-[15px] text-ink">Link your account once and your designs appear here, ready to use without downloading. {canva.configured ? "Your keys are in, so you only need to sign in to Canva." : "It takes two keys from Canva, and the steps are on the Integrations page."}</p>
            {canva.configured ? (
              <form action={connectCanvaAction}>
                <button className="btn btn-primary">Connect Canva</button>
              </form>
            ) : (
              <Link href="/integrations#plan-canva" className="btn btn-primary no-underline">
                See the steps
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
