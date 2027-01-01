import type { Metadata } from "next";
import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { CopyButton } from "@/components/copy-button";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { CARE, FIRST_THREE, NAMES, NAMES_NOTE, PODCAST, PODCAST_FACT, QUESTIONS, SHAPE } from "@/lib/podcast";
import { PHASES } from "@/lib/strategy-plan";
import { getSetting } from "@/lib/system";
import { Guests } from "./guests";

export const metadata: Metadata = { title: "Podcast" };
export const dynamic = "force-dynamic";

export default async function PodcastPage() {
  const user = await requireUser("viewer");
  const guests = await getSetting(await getDb(), "podcastGuests");
  return (
    <div className="space-y-16">
      <PageHeader eyebrow="Podcast" title="Who is she, really" emphasis="really" description="Conversations with strong women about who they are, not what they're known for." />

      <section aria-labelledby="idea" className="feature grid gap-8 rounded-[28px] p-7 sm:p-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <h2 id="idea" className="font-serif text-[2.2rem] font-medium italic leading-[1.1] text-ink sm:text-[3rem]">
            {PODCAST.promise.replace(/\.$/, "")}
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-ink">{PODCAST.idea}</p>
        </div>
        <div className="rounded-[22px] bg-white p-6">
          <h3 className="text-[1.5rem] font-medium text-ink">What to call it</h3>
          <ul className="mt-3 space-y-3 text-[14.5px]">
            {NAMES.map((n) => (
              <li key={n.name}>
                <strong className="font-serif text-[1.35rem] font-medium text-ink">{n.name}</strong>
                <span className="block">{n.why}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13px]">{NAMES_NOTE}</p>
        </div>
      </section>

      <section aria-labelledby="shape">
        <h2 id="shape" className="text-[2rem] text-ink sm:text-[2.5rem]">
          One <em>episode</em>
        </h2>
        <ol className="mt-5 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
          {SHAPE.map((s) => (
            <li key={s.time} className="grid gap-1 py-4 md:grid-cols-[9.5rem_minmax(0,1fr)_minmax(0,1.2fr)] md:items-baseline md:gap-8">
              <span className="text-[14px] font-semibold text-ink lining-nums">{s.time}</span>
              <span className="text-[15px]">{s.what}</span>
              <span className="font-serif text-[1.35rem] font-medium italic leading-snug text-ink">{s.say}</span>
            </li>
          ))}
        </ol>
      </section>

      <Guests guests={guests} canEdit={user.role !== "viewer"} />

      <section aria-labelledby="questions">
        <h2 id="questions" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Questions that find <em>her</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">Choose five at most. Then follow what she says, not the list. Each one can also be a post on its own.</p>
        <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
          {QUESTIONS.map((g, i) => (
            <div key={g.title} className={`rounded-[22px] p-5 sm:p-6 ${g.tint} ${i === QUESTIONS.length - 1 ? "lg:col-span-2" : ""}`}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[1.6rem] font-medium leading-tight text-ink">{g.title}</h3>
                <CopyButton text={g.asks.join("\n")}>Copy these</CopyButton>
              </div>
              <ul className="mt-3 space-y-2 text-[15px] leading-snug text-ink">
                {g.asks.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="start" className="grid gap-10 lg:grid-cols-2">
        <div>
          <h2 id="start" className="text-[2rem] text-ink sm:text-[2.5rem]">
            Start with <em>three</em>
          </h2>
          <ol className="mt-5 space-y-4 text-[15px]">
            {FIRST_THREE.map(([t, d]) => (
              <li key={t}>
                <strong className="block text-ink">{t}</strong>
                {d}
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[14px]">
            {PODCAST_FACT.text}{" "}
            <a href={PODCAST_FACT.href} target="_blank" rel="noreferrer noopener">
              {PODCAST_FACT.source}
            </a>
          </p>
        </div>
        <div>
          <h2 className="text-[2rem] text-ink sm:text-[2.5rem]">
            Look after <em>her</em>
          </h2>
          <ul className="mt-5 space-y-4 text-[15px]">
            {CARE.map(([t, d]) => (
              <li key={t}>
                <strong className="block text-ink">{t}</strong>
                {d}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="months" className="rounded-[28px] bg-peachcream p-6 sm:p-8">
        <h2 id="months" className="text-[2rem] text-ink sm:text-[2.4rem]">
          What to talk about <em>when</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">Your 2027 plan already gives each month one subject. Let each episode follow it.</p>
        <ul className="mt-5 grid gap-x-10 gap-y-4 md:grid-cols-2">
          {PHASES.map((p) => (
            <li key={p.key} className="text-[15px]">
              <strong className="text-ink">{p.month}.</strong> {p.question}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/women" className="btn no-underline">
            Women to know <Chevron />
          </Link>
          <Link href="/get-published#podcasts" className="btn no-underline">
            Podcasts you could go on first <Chevron />
          </Link>
        </div>
      </section>
    </div>
  );
}
