import type { Metadata } from "next";
import { getDb } from "@/db";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getOutletMarks, OUTLETS, OUTLETS_CHECKED, PODCAST_NOTE, PODCASTS, PODCASTS_CHECKED, REGIONS, TO_CHECK, type Outlet, type OutletStatus, type Region } from "@/lib/outlets";
import { markOutletAction } from "./actions";

export const metadata: Metadata = { title: "Get published" };
export const dynamic = "force-dynamic";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-");

/** One brand pair per region: the solid colour inside its own light tint, as in the brand pillars. */
const PAIR: Record<Region, { solid: string; light: string }> = {
  Australia: { solid: "bg-signal", light: "bg-redmist" },
  Europe: { solid: "bg-blush", light: "bg-shell" },
  America: { solid: "bg-hot", light: "bg-rosemist" },
  Asia: { solid: "bg-rose", light: "bg-candy" },
  "Online, from anywhere": { solid: "bg-gold", light: "bg-peachcream" },
};

const BEFORE = [
  ["Send it there first.", "Most won't take a story that's already been published, and your own website can count. Share it yourself once theirs is out."],
  ["One outlet at a time.", "Wait for an answer, or tell them you're moving on, before you send it elsewhere."],
  ["Write it yourself.", "Some refuse anything written with AI, and the rest want your real voice. Keep Ava for the posts that share it afterwards."],
  ["Only tell what's yours.", "If another woman is in it, get her yes in writing and change what could identify her."],
];

function Mark({ id, to, name, children }: { id: string; to: OutletStatus | null; name: string; children: string }) {
  return (
    <form action={markOutletAction.bind(null, id, to)}>
      <button className="min-h-11 cursor-pointer text-[14px] font-bold text-deepred underline underline-offset-4" aria-label={`${name}: ${children}`}>
        {children}
      </button>
    </form>
  );
}

function OutletRow({ o, mark, canEdit }: { o: Outlet; mark?: OutletStatus; canEdit: boolean }) {
  return (
    <li id={o.id} className="scroll-mt-6 border-b border-[rgb(188_0_7/0.2)]">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-5 py-6 [&::-webkit-details-marker]:hidden">
          <span className="grid min-w-0 flex-1 gap-x-10 gap-y-2 lg:grid-cols-[17rem_minmax(0,1fr)]">
            <span>
              <span className="block font-serif text-[1.55rem] font-medium leading-tight text-ink group-hover:text-deepred">{o.name}</span>
              <span className="mt-1 block text-[13.5px]">{o.place}</span>
            </span>
            <span>
              <span className="block max-w-2xl text-[15.5px] leading-relaxed text-ink">{o.wants}</span>
              {(o.ai === "none" || mark) && (
                <span className="mt-3 flex flex-wrap gap-2 text-[13px] font-bold">
                  {mark && <span className="rounded-[8px] bg-signal px-3 py-1 text-white">{mark === "sent" ? "Sent" : "Published"}</span>}
                  {o.ai === "none" && <span className="rounded-[8px] bg-peachcream px-3 py-1 text-ink">No AI writing</span>}
                </span>
              )}
            </span>
          </span>
          <span aria-hidden className="mt-1 text-[1.5rem] font-light leading-none text-deepred transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <div className="pb-8 lg:pl-[19.5rem]">
          <dl className="grid max-w-2xl gap-5 text-[14.5px] leading-snug sm:grid-cols-3">
            {[
              ["Length", o.length],
              ["Pay", o.pay],
              ["How to send", o.send],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-bold text-ink">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
          </dl>
          {o.note && (
            <p className="mt-5 max-w-2xl text-[14.5px] text-ink">
              <strong>Good to know.</strong> {o.note}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href={o.href} target="_blank" rel="noreferrer" className="btn btn-primary" aria-label={`Read the guidelines from ${o.name}, opens in a new tab`}>
              Read their guidelines
            </a>
            {canEdit && !mark && <Mark id={o.id} to="sent" name={o.name}>I sent one</Mark>}
            {canEdit && mark === "sent" && <Mark id={o.id} to="published" name={o.name}>They published it</Mark>}
            {canEdit && mark && <Mark id={o.id} to={null} name={o.name}>Clear</Mark>}
          </div>
        </div>
      </details>
    </li>
  );
}

export default async function GetPublishedPage() {
  const user = await requireUser("viewer");
  const marks = await getOutletMarks(await getDb());
  const canEdit = user.role !== "viewer";
  const values = Object.values(marks);

  return (
    <div className="space-y-20">
      <div>
        <PageHeader eyebrow="Publish" title="Send your story further." emphasis="further" description={`${OUTLETS.length} magazines, websites and communities that publish women's own stories.`} />
        <nav aria-label="Regions" className="-mt-2 flex flex-wrap gap-2">
          {REGIONS.map((r) => (
            <a key={r} href={`#${slug(r)}`} className="inline-flex min-h-9 items-center gap-2.5 rounded-[10px] px-3 text-[13px] font-medium text-ink no-underline ring-1 ring-inset ring-blush hover:bg-shell">
              <span aria-hidden className={`h-3 w-3 rounded-full ${PAIR[r].solid}`} />
              {r}
            </a>
          ))}
          <a href="#podcasts" className="inline-flex min-h-9 items-center rounded-[10px] px-3 text-[13px] font-medium text-ink no-underline ring-1 ring-inset ring-blush hover:bg-shell">
            Podcasts
          </a>
        </nav>
        {values.length > 0 && (
          <p className="mt-6 text-[15px] font-bold text-ink">
            {values.length} sent, {values.filter((v) => v === "published").length} published.
          </p>
        )}
      </div>

      <section aria-labelledby="before">
        <h2 id="before" className="text-[2rem] text-ink sm:text-[2.4rem]">
          Before you <em>send it</em>
        </h2>
        <ol className="mt-7 grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
          {BEFORE.map(([t, d]) => (
            <li key={t}>
              <strong className="block font-serif text-[1.45rem] font-medium leading-tight text-deepred">{t}</strong>
              <span className="mt-2 block text-[14.5px] leading-relaxed">{d}</span>
            </li>
          ))}
        </ol>
      </section>

      {REGIONS.map((r) => {
        const list = OUTLETS.filter((o) => o.region === r);
        return (
          <section key={r} id={slug(r)} aria-labelledby={`${slug(r)}-title`} className="scroll-mt-6">
            <div className="flex items-end gap-5 border-b border-[rgb(188_0_7/0.2)] sm:gap-10">
              {/* The brand pillar arch: solid inside its light tint. */}
              <div aria-hidden className={`flex h-16 w-28 shrink-0 items-end justify-center rounded-t-full sm:h-28 sm:w-[17rem] ${PAIR[r].light}`}>
                <div className={`h-10 w-14 rounded-t-full sm:h-[4.4rem] sm:w-36 ${PAIR[r].solid}`} />
              </div>
              <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-4">
                <h2 id={`${slug(r)}-title`} className="text-[1.9rem] font-medium leading-none text-ink sm:text-[2.8rem]">
                  {r}
                </h2>
                <p className="text-[14.5px]">
                  {list.length} {list.length === 1 ? "place" : "places"}
                </p>
              </div>
            </div>
            <ul>
              {list.map((o) => (
                <OutletRow key={o.id} o={o} mark={marks[o.id]} canEdit={canEdit} />
              ))}
            </ul>
          </section>
        );
      })}

      <section id="podcasts" aria-labelledby="podcasts-title" className="scroll-mt-6">
        <h2 id="podcasts-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
          Tell it <em>out loud</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Two Australian podcasts that ask women for their stories. Listen to an episode before you write.</p>
        <div className="mt-7 grid items-start gap-5 lg:grid-cols-3">
          {PODCASTS.map((p) => (
            <article key={p.id} className="rounded-[22px] bg-shell p-6 text-[14.5px]">
              <h3 className="text-[1.6rem] font-medium leading-tight text-ink">{p.name}</h3>
              <p className="mt-1 text-[13.5px]">{p.who}</p>
              <p className="mt-4 text-ink">{p.wants}</p>
              <p className="mt-3">
                <strong className="text-ink">For you.</strong> {p.fit}
              </p>
              <p className="mt-3">
                <strong className="text-ink">How.</strong> {p.how}
              </p>
              <a href={p.href} target="_blank" rel="noreferrer" className="btn mt-5 no-underline" aria-label={`Open the ${p.name} page in a new tab`}>
                Open their page
              </a>
            </article>
          ))}
          <div className="rounded-[22px] bg-peachcream p-6 text-[14.5px] text-ink">
            <h3 className="text-[1.6rem] font-medium leading-tight">A short note to the host</h3>
            <ol className="mt-4 list-decimal space-y-2 pl-5 marker:font-bold marker:text-deepred">
              {PODCAST_NOTE.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          </div>
        </div>
        <p className="mt-5 text-[14px]">Their pages were read on {PODCASTS_CHECKED}.</p>
      </section>

      <section id="check" aria-labelledby="check-title" className="scroll-mt-6">
        <h2 id="check-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
          Check these <em>first</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">They look like a good fit, but we couldn&apos;t confirm how they take stories today. Open the page before you write.</p>
        <ul className="mt-7 grid gap-x-10 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
          {TO_CHECK.map((o) => (
            <li key={o.name}>
              <a href={o.href} target="_blank" rel="noreferrer" className="text-[15.5px] font-bold">
                {o.name}
              </a>
              <p className="mt-1 text-[14.5px] leading-relaxed">{o.why}</p>
            </li>
          ))}
        </ul>
        <p className="mt-10 max-w-2xl text-[14px]">Guidelines read on {OUTLETS_CHECKED}. Rules and pay change, so read theirs again before you send anything.</p>
      </section>
    </div>
  );
}
