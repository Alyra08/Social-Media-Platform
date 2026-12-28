import Link from "next/link";
import { Letters } from "@/components/letters";
import { ASK_HER, CIRCLE_LETTERS, CIRCLE_ORDER, DOUBTS, HER_YES } from "@/lib/circle-letters";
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
              <span className={e.status === "published" ? "pill-ok pill" : e.status === "cancelled" ? "pill-red pill" : "pill"}>{EVENT_STATUS[e.status] ?? e.status}</span>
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

      <section id="letters" aria-labelledby="letters-title" className="mt-14 scroll-mt-6">
        <h2 id="letters-title">Four letters around a circle</h2>
        <p className="mt-2 max-w-2xl text-[15px]">So she knows what to expect before she walks in. Fill in the brackets and send them yourself: the studio doesn&apos;t send these for you.</p>
        <Letters letters={CIRCLE_LETTERS} />
      </section>

      <section id="order" aria-labelledby="order-title" className="mt-14 scroll-mt-6">
        <h2 id="order-title">Ninety minutes, start to finish</h2>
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
        <h2 id="doubts-title">What nearly stops her</h2>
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
        <h2 id="her-words-title">Asking for her words</h2>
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
