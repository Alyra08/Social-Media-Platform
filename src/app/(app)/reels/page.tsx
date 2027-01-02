import type { Metadata } from "next";
import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { PageHeader } from "@/components/ui";
import { aiEnabled } from "@/lib/ai/client";
import { and, asc, eq, gte, lt, notInArray } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { CAROUSEL_CHECK, FILM_DAY, FORMATS, isNewYearWeek, NEW_YEAR_STORIES, STORY_QUESTIONS, STUDY, TWO_JOBS, SERIES } from "@/lib/formats";
import { getIdeas } from "@/lib/ideas";
import { kindOf } from "@/lib/content-kinds";
import { LEFT_OUT, LOOP, loopStep, SHAPES, storyRun, weekPlan, withDrafts } from "@/lib/reels";
import { currentPhase } from "@/lib/strategy-plan";
import { postPerformance } from "@/lib/analytics";
import { getTests } from "@/lib/tests-kept";
import { AgainDesk } from "./again-desk";
import { Desk } from "./desk";
import { LineBank } from "./line-bank";

export const metadata: Metadata = { title: "Reels and Stories" };
export const dynamic = "force-dynamic";

const SECTIONS = [
  ["week", "Your week"],
  ["write", "Write and check"],
  ["loop", "All the way round"],
  ["again", "Say it again"],
  ["starts", "Ways to start"],
  ["lines", "First lines"],
  ["formats", "Whole shapes"],
  ["jobs", "Two jobs"],
  ["study", "Study a post"],
  ["film", "One filming day"],
  ["story", "Your story"],
  ["stories", "Stories"],
  ["series", "Series"],
  ["leave", "What to leave"],
] as const;

export default async function ReelsPage() {
  const user = await requireUser("viewer");
  const now = new Date();
  const suggested = weekPlan(now);
  const db = await getDb();
  const start = new Date(`${suggested[0].date}T00:00:00+10:00`);
  const planned = await db
    .select({ id: posts.id, hook: posts.hook, format: posts.format, ending: posts.callToAction, concept: posts.designConcept, at: posts.scheduledAt })
    .from(posts)
    .where(and(eq(posts.platform, "instagram"), notInArray(posts.status, ["denied", "archived"]), gte(posts.scheduledAt, start), lt(posts.scheduledAt, new Date(start.getTime() + 7 * 86400_000))))
    .orderBy(asc(posts.scheduledAt));
  const week = withDrafts(suggested, planned.map((p) => ({ id: p.id, hook: p.hook, ending: p.ending, concept: p.concept, format: p.format === "reel" ? "Reel" : kindOf(p.format, "instagram").label, date: new Date(p.at!.getTime() + 10 * 3600_000).toISOString().slice(0, 10) })));
  const [ideas, tests, perf] = await Promise.all([getIdeas(db), getTests(db), postPerformance(db, new Date(now.getTime() - 120 * 86400_000), now)]);
  // Her own posts, by how often they were sent and saved for each person reached.
  const kept = (p: (typeof perf)[number]) => (p.shares + p.saves) / p.reach;
  const loved = perf.filter((p) => p.hook && p.reach > 0 && kept(p) > 0).sort((a, b) => kept(b) - kept(a)).slice(0, 5).map((p) => ({ hook: p.hook, kept: Math.round(kept(p) * 10_000) / 10 }));
  const phase = currentPhase(now);
  const step = loopStep(week[0].date, phase);

  return (
    <div className="space-y-20">
      <div>
        <PageHeader eyebrow="Create" title="Say the true thing first." emphasis="true thing" description="Plan the week, write the first line, and check it's kind, clear and short enough to say out loud." />
        <nav aria-label="On this page" className="-mt-2 flex flex-wrap gap-2">
          {SECTIONS.map(([id, l]) => (
            <a key={id} href={`#${id}`} className="inline-flex min-h-9 items-center rounded-[10px] px-3 text-[13px] font-medium text-ink no-underline ring-1 ring-inset ring-blush hover:bg-shell">
              {l}
            </a>
          ))}
        </nav>
        <div className="mt-8 max-w-3xl">
          <p className="label text-deepred">
            {week[0].date.startsWith(phase.key) ? `${phase.month} · ${step.week}, ${step.name.toLowerCase()}` : `Coming up in ${phase.month}`}
          </p>
          <p className="mt-2 text-[15.5px]">
            <strong className="text-ink">{phase.title}.</strong> {phase.aim}{" "}
            <Link href="/strategy#now" className="font-bold">
              See the month
            </Link>
          </p>
          {phase.fact && (
            <p className="mt-2 text-[14.5px]">
              {phase.fact.text}{" "}
              <a href={phase.fact.href} target="_blank" rel="noreferrer">
                {phase.fact.source}
              </a>
            </p>
          )}
          {phase.care && <p className="mt-3 text-[15px] font-bold text-ink">This is a hard subject. Put support details on every post, and keep the replies private.</p>}
        </div>
      </div>

      <Desk week={week} ideas={ideas} ai={aiEnabled()} canWrite={user.role !== "viewer"} />

      <section id="loop" aria-labelledby="loop-title" className="scroll-mt-6">
        <h2 id="loop-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          One idea, <em>all the way round</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Each post should teach you something for the next one. Ava does the reading and the first draft. The rest is you.</p>
        <ol className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {LOOP.map((s, i) => (
            <li key={s.name} className="flex flex-col rounded-[22px] bg-shell p-5">
              <span className="flex items-center justify-between gap-2">
                <span aria-hidden className="font-serif text-[1.9rem] font-medium leading-none text-deepred lining-nums">{i + 1}</span>
                <span className="pill">{s.who}</span>
              </span>
              <strong className="mt-4 font-serif text-[1.35rem] font-medium leading-tight text-ink">{s.name}</strong>
              <span className="mt-1.5 text-[14.5px] leading-snug">{s.what}</span>
              <Link href={s.href} className="mt-auto inline-flex min-h-11 items-end gap-1.5 pt-3 text-[14px] font-semibold">
                {s.label} <Chevron />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <AgainDesk loved={loved} tests={tests} ai={aiEnabled()} canWrite={user.role !== "viewer"} now={now.toISOString()} />

      <section id="starts" aria-labelledby="starts-title" className="scroll-mt-6">
        <h2 id="starts-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Fourteen ways <em>to start</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">What you say and what&apos;s on screen should be different. Keep the screen to six words or fewer.</p>
        <ul className="mt-6 grid gap-x-12 md:grid-cols-2">
          {SHAPES.map((s) => (
            <li key={s.id} className="border-b border-[rgb(188_0_7/0.2)]">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-start gap-4 py-5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold">{s.name}</span>
                    <span className="mt-1 block font-serif text-[1.4rem] font-medium leading-snug text-ink group-hover:text-deepred">{s.example}</span>
                  </span>
                  <span aria-hidden className="text-[1.5rem] font-light leading-none text-deepred transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <dl className="space-y-3 pb-6 text-[14.5px] leading-snug">
                  {[
                    ["The shape", s.shape],
                    ["On screen", s.onScreen],
                    ["Good for", s.use],
                    ["Take care", s.care],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
                      <dt className="font-bold text-ink">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <LineBank />

      <section id="formats" aria-labelledby="formats-title" className="scroll-mt-6">
        <h2 id="formats-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Eleven whole <em>shapes</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">For when you have the idea and not the order. Open one, then write it slide by slide or clip by clip.</p>
        <ul className="mt-6 grid gap-x-12 md:grid-cols-2">
          {FORMATS.map((f) => (
            <li key={f.id} className="border-b border-[rgb(188_0_7/0.2)]">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-start gap-4 py-5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px]">
                      <strong>{f.name}</strong> · {f.kind}, {f.size}
                    </span>
                    <span className="mt-1 block font-serif text-[1.4rem] font-medium leading-snug text-ink group-hover:text-deepred">{f.example}</span>
                  </span>
                  <span aria-hidden className="text-[1.5rem] font-light leading-none text-deepred transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <ol className="list-decimal space-y-1.5 pl-5 text-[14.5px] leading-snug marker:font-bold marker:text-deepred">
                  {f.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <p className="pb-6 pt-4 text-[14.5px] leading-snug">
                  <strong className="text-ink">Take care.</strong> {f.care}
                </p>
              </details>
            </li>
          ))}
        </ul>
        <Link href="/create#blank" className="mt-6 inline-flex min-h-11 items-center text-[15px] font-bold">
          Write one yourself in the design studio
        </Link>
      </section>

      <section id="carousel-check" aria-labelledby="carousel-check-title" className="scroll-mt-6 rounded-[28px] bg-shell p-7 sm:p-10">
        <h2 id="carousel-check-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Before a carousel <em>goes out</em>
        </h2>
        <ol className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
          {CAROUSEL_CHECK.map((c) => (
            <li key={c.name}>
              <strong className="block font-serif text-[1.35rem] font-medium leading-tight text-deepred">{c.name}</strong>
              <span className="mt-1.5 block text-[14.5px] leading-relaxed text-ink">{c.what}</span>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[14px]">Ava follows these too.</p>
      </section>

      <section id="series" aria-labelledby="series-title" className="scroll-mt-6">
        <h2 id="series-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Three series <em>to choose from</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Pick one. Same first line and same cover each week, so she knows it&apos;s you before she reads your name. I&apos;d start with the first: you&apos;d never run out of episodes.</p>
        <ol className="mt-7 grid gap-x-10 gap-y-10 lg:grid-cols-3">
          {SERIES.map((s) => (
            <li key={s.name} className="flex flex-col border-t border-[rgb(188_0_7/0.2)] pt-5">
              <h3 className="text-[1.6rem] font-medium text-deepred">{s.name}</h3>
              <p className="mt-1 text-[14.5px]">{s.shape}</p>
              <p className="mt-4 font-serif text-[1.35rem] font-medium leading-snug text-ink">{s.opens}</p>
              <ol className="mt-4 space-y-1.5 text-[15px] text-ink">
                {s.episodes.map((e, i) => (
                  <li key={e} className="grid grid-cols-[1.5rem_minmax(0,1fr)]">
                    <span className="font-bold text-deepred lining-nums">{i + 1}</span>
                    {e}
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-[14.5px]">
                <strong className="text-ink">The cover.</strong> {s.cover}
              </p>
              <p className="mt-2 text-[14.5px]">
                <strong className="text-ink">Take care.</strong> {s.care}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section id="jobs" aria-labelledby="jobs-title" className="scroll-mt-6">
        <h2 id="jobs-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Two kinds of post, <em>two different jobs</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">A good week has both. If you have only one, she either never meets you or never comes back.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {TWO_JOBS.map((j, i) => (
            <div key={j.title} className={`rounded-[22px] p-6 sm:p-8 ${i ? "bg-peach" : "bg-shell"}`}>
              <h3 className="text-[1.7rem] font-medium text-deepred">{j.title}</h3>
              <p className="mt-1 text-[15px] text-ink">{j.asks}</p>
              <ul className="mt-5 divide-y divide-[rgb(188_0_7/0.2)] text-[15px] text-ink">
                {j.items.map((x) => (
                  <li key={x} className="py-2.5">
                    {x}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[14.5px] font-bold text-ink">{j.day}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="study" aria-labelledby="study-title" className="scroll-mt-6">
        <h2 id="study-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Study a post <em>you loved</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Start from something that moved you, not a blank page. Answer these on paper, then close it. Learn how it works and leave the words with her.</p>
        <ol className="mt-6 grid gap-x-12 md:grid-cols-2">
          {STUDY.map((s, i) => (
            <li key={s.q} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 border-b border-[rgb(188_0_7/0.2)] py-4">
              <span aria-hidden className="font-serif text-[1.35rem] font-medium leading-snug text-deepred lining-nums">{i + 1}</span>
              <span>
                <span className="block font-serif text-[1.35rem] font-medium leading-snug text-ink">{s.q}</span>
                <span className="mt-0.5 block text-[14.5px]">{s.why}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[15px]">
          Your own best posts teach you more than anyone else&apos;s. See <Link href="/analytics#sunday">your last seven</Link>, or add one to <Link href="/resonates#record">your record</Link>.
        </p>
      </section>

      <section id="film" aria-labelledby="film-title" className="scroll-mt-6">
        <h2 id="film-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Two weeks of posts, <em>in one afternoon</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Four hours, including a rest. It makes four Reels and four carousels, so the other days are for people.</p>
        <ol className="mt-6 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
          {FILM_DAY.map((f) => (
            <li key={f.name} className="grid gap-x-10 gap-y-1 py-4 text-[15px] md:grid-cols-[7rem_14rem_minmax(0,1fr)]">
              <span className="font-bold text-deepred lining-nums">{f.minutes} minutes</span>
              <strong className="text-ink">{f.name}</strong>
              <span>{f.what}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="story" aria-labelledby="story-title" className="scroll-mt-6">
        <h2 id="story-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Your story, <em>one question at a time</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Answer one a week, out loud, into your phone. Your own words are the part nobody else can write.</p>
        <ol className="mt-7 grid gap-x-12 gap-y-7 md:grid-cols-2">
          {STORY_QUESTIONS.map((s, i) => (
            <li key={s.q} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2">
              <span aria-hidden className="font-serif text-[1.4rem] font-medium leading-snug text-deepred lining-nums">{i + 1}</span>
              <span>
                <span className="block font-serif text-[1.4rem] font-medium leading-snug text-ink">{s.q}</span>
                <span className="mt-1 block text-[14.5px]">Becomes: {s.becomes}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section id="stories" aria-labelledby="stories-title" className="scroll-mt-6">
        <h2 id="stories-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Five Stories, <em>one conversation</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">For the days you feel like talking. Skip it when you don&apos;t.</p>
        <ol className="mt-7 grid gap-x-8 gap-y-8 sm:grid-cols-2 xl:grid-cols-5">
          {storyRun(phase.question).map((s, i) => (
            <li key={s.name} className="flex flex-col">
              <span className="font-serif text-[1.45rem] font-medium leading-tight text-deepred">
                {i + 1}. {s.name}
              </span>
              <span className="mt-2 text-[14.5px] leading-relaxed">{s.what}</span>
              {s.sticker !== "None" && <span className="mt-2 text-[14px] font-bold text-ink">{s.sticker}</span>}
            </li>
          ))}
        </ol>
        {isNewYearWeek(now) && (
          <div className="mt-12 rounded-[14px] bg-peachcream p-6 sm:p-8">
            <h3 className="text-[1.6rem]">Six for New Year&apos;s Eve</h3>
            <p className="mt-1 max-w-2xl text-[15px] text-ink">For the woman seeing it in alone. Her answers are your January posts.</p>
            <ol className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
              {NEW_YEAR_STORIES.map((s, i) => (
                <li key={s.name} className="text-[14.5px] leading-relaxed text-ink">
                  <strong className="block text-[15.5px]">
                    {i + 1}. {s.name}
                  </strong>
                  {s.what}
                  {s.sticker !== "None" && <span className="mt-1 block font-bold">{s.sticker}</span>}
                </li>
              ))}
            </ol>
          </div>
        )}
        <p className="mt-8 max-w-2xl text-[15.5px]">
          When she answers, reply yourself.{" "}
          <Link href="/inbox#talking" className="font-bold">
            What to say in the messages
          </Link>
        </p>
      </section>

      <section id="leave" aria-labelledby="leave-title" className="scroll-mt-6">
        <h2 id="leave-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Popular, and <em>not for you</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">These get attention. They also cost trust, so the checks above will flag the ones they recognise.</p>
        <ul className="mt-6 divide-y divide-[rgb(188_0_7/0.2)]">
          {LEFT_OUT.map((l) => (
            <li key={l.name} className="grid gap-x-10 gap-y-1 py-4 text-[15px] md:grid-cols-3">
              <strong className="text-ink">{l.name}</strong>
              <span>{l.why}</span>
              <span className="text-ink">{l.instead}</span>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-[15px]">
          To see what&apos;s rising elsewhere, use <Link href="/ava#radar">Ava&apos;s trend radar</Link>. To see what your own women send on, look in <Link href="/analytics#working">Analytics</Link>.
        </p>
      </section>
    </div>
  );
}
