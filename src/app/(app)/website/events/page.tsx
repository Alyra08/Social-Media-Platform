import Link from "next/link";
import { Letters } from "@/components/letters";
import { ASK_HER, CIRCLE_LETTERS, CIRCLE_ORDER, DOUBTS, HER_YES } from "@/lib/circle-letters";
import { BESTIE_CARE, BESTIE_STEPS, BESTIE_YEAR } from "@/lib/bestie-year";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { eventRsvps, events } from "@/db/schema";
import { Empty, PageHeader } from "@/components/ui";
import { formatBrisbane } from "@/lib/scheduling";
import { EVENT_STATUS, WebsiteTabs } from "../tabs";
import { createEventAction } from "../actions";
import { EventFields } from "./event-form";

export default async function EventsAdmin() {
  const db = await getDb();
  const rows = await db
    .select({ e: events, going: sql<number>`count(${eventRsvps.id}) filter (where ${eventRsvps.status} = 'going')::int` })
    .from(events)
    .leftJoin(eventRsvps, eq(eventRsvps.eventId, events.id))
    .groupBy(events.id)
    .orderBy(desc(events.startsAt))
    .limit(100);

  return (
    <div>
      <PageHeader eyebrow="Events and meetups" title="Bring people together." emphasis="together" />
      <WebsiteTabs current="/website/events" />

      {rows.length === 0 ? (
        <Empty title="No events yet.">
          <p>Create one below. It goes on the website once you approve and publish it.</p>
        </Empty>
      ) : (
        <ul className="card mb-10 divide-y divide-rosemist">
          {rows.map(({ e, going }) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <Link href={`/website/events/${e.id}`} className="font-serif text-xl font-light text-deepred no-underline hover:underline">
                  {e.title}
                </Link>
                <p className="text-sm">
                  {formatBrisbane(e.startsAt)} · {going}
                  {e.capacity ? ` of ${e.capacity}` : ""} going
                </p>
              </div>
              <span className={e.status === "cancelled" ? "pill-alert pill" : "pill"}>{EVENT_STATUS[e.status] ?? e.status}</span>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="new-event">
        <h2 id="new-event" className="mb-3">
          New event
        </h2>
        <form action={createEventAction} className="card space-y-4">
          <EventFields />
          <button className="btn btn-primary">Create the draft</button>
        </form>
      </section>

      <section id="bestie-year" aria-labelledby="bestie-year-title" className="mt-14 scroll-mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="bestie-year-title">Twelve months, twelve bestie <em>events</em></h2>
          <span className="pill">Idea</span>
        </div>
        <p className="mt-2 max-w-2xl text-[15px]">One a month, for friends to hold wherever they live. Seasons flip across the world, so each has a warm version and a cold one.</p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {BESTIE_YEAR.map((b) => (
            <li key={b.month} className="rounded-[22px] border border-[rgb(235_65_123/0.2)] bg-white p-6 text-[14.5px]">
              <span className="label text-deepred">{b.month}</span>
              <h3 className="mt-2 font-serif text-[1.5rem] font-medium leading-tight text-ink">{b.name}</h3>
              <p className="mt-3">
                <strong className="text-ink">Warm.</strong> {b.warm}
              </p>
              <p className="mt-1.5">
                <strong className="text-ink">Cold.</strong> {b.cold}
              </p>
              {b.note && <p className="mt-3 rounded-[10px] bg-shell px-3.5 py-2.5 text-ink">{b.note}</p>}
            </li>
          ))}
        </ol>
        <div className="mt-10 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div>
            <h3>How it could grow into a community</h3>
            <ol className="mt-3 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)] text-[15px]">
              {BESTIE_STEPS.map((s, n) => (
                <li key={s.name} className="grid grid-cols-[1.75rem_minmax(0,1fr)] py-4">
                  <span className="font-serif text-[1.3rem] leading-tight text-deepred lining-nums">{n + 1}</span>
                  <span>
                    <strong className="text-ink">{s.name}.</strong> {s.what}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3>So every woman feels welcome</h3>
            <ul className="mt-3 space-y-3 text-[15px]">
              {BESTIE_CARE.map((c) => (
                <li key={c} className="flex gap-3">
                  <span aria-hidden className="mt-[8px] h-[7px] w-[7px] shrink-0 rounded-full bg-hot" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="letters" aria-labelledby="letters-title" className="mt-14 scroll-mt-6">
        <h2 id="letters-title">Four letters around a <em>circle</em></h2>
        <p className="mt-2 max-w-2xl text-[15px]">So she knows what to expect before she walks in. Fill in the brackets and send them yourself: the studio doesn&apos;t send these for you.</p>
        <Letters letters={CIRCLE_LETTERS} />
      </section>

      <section id="order" aria-labelledby="order-title" className="mt-14 scroll-mt-6">
        <h2 id="order-title">Ninety minutes, start to <em>finish</em></h2>
        <p className="mt-2 max-w-2xl text-[15px]">A running order for a circle, so you can stop watching the clock and look at her.</p>
        <ol className="mt-5 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
          {CIRCLE_ORDER.map((o) => (
            <li key={o.name} className="grid gap-x-10 gap-y-1 py-4 text-[15px] md:grid-cols-[7rem_10rem_minmax(0,1fr)]">
              <span className="font-bold text-deepred lining-nums">{o.minutes} minutes</span>
              <strong className="text-ink">{o.name}</strong>
              <span>{o.what}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="doubts" aria-labelledby="doubts-title" className="mt-14 scroll-mt-6">
        <h2 id="doubts-title">What nearly stops <em>her</em></h2>
        <p className="mt-2 max-w-2xl text-[15px]">Answer these before she has to ask. Put them on the event page, or take one at a time for a Friday post.</p>
        <dl className="mt-5 grid gap-x-12 border-t border-[rgb(188_0_7/0.2)] md:grid-cols-2">
          {DOUBTS.map((d) => (
            <div key={d.she} className="border-b border-[rgb(188_0_7/0.2)] py-5">
              <dt className="font-serif text-[1.35rem] font-medium leading-snug text-ink">&ldquo;{d.she}&rdquo;</dt>
              <dd className="mt-1.5 text-[15px]">{d.you}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="her-words" aria-labelledby="her-words-title" className="mt-14 scroll-mt-6 rounded-[22px] bg-candy p-6 sm:p-9">
        <h2 id="her-words-title">Asking for her <em>words</em></h2>
        <div className="mt-4 grid gap-x-12 gap-y-5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ol className="space-y-2.5">
            {ASK_HER.map((q, n) => (
              <li key={q} className="grid grid-cols-[1.5rem_minmax(0,1fr)] font-serif text-[1.3rem] leading-snug text-ink">
                <span className="text-deepred lining-nums">{n + 1}</span>
                {q}
              </li>
            ))}
          </ol>
          <div className="text-[15px]">
            <h3 className="mb-2 text-[1.4rem] font-medium">Before you use any of it</h3>
            <p>{HER_YES}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
