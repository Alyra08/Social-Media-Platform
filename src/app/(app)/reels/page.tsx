import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { aiEnabled } from "@/lib/ai/client";
import { requireUser } from "@/lib/auth";
import { LEFT_OUT, loopStep, SHAPES, storyRun, weekPlan } from "@/lib/reels";
import { currentPhase } from "@/lib/strategy-plan";
import { Desk } from "./desk";

export const metadata: Metadata = { title: "Reels and Stories" };
export const dynamic = "force-dynamic";

const SECTIONS = [
  ["week", "Your week"],
  ["write", "Write and check"],
  ["starts", "Ways to start"],
  ["stories", "Stories"],
  ["leave", "What to leave"],
] as const;

export default async function ReelsPage() {
  const user = await requireUser("viewer");
  const now = new Date();
  const week = weekPlan(now);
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

      <Desk week={week} ai={aiEnabled()} canWrite={user.role !== "viewer"} />

      <section id="starts" aria-labelledby="starts-title" className="scroll-mt-6">
        <h2 id="starts-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Twelve ways <em>to start</em>.
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">What you say and what&apos;s on screen should be different. Keep the screen to six words or fewer.</p>
        <ul className="mt-6 grid gap-x-12 md:grid-cols-2">
          {SHAPES.map((s) => (
            <li key={s.id} className="border-b border-[rgb(188_0_7/0.16)]">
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

      <section id="stories" aria-labelledby="stories-title" className="scroll-mt-6">
        <h2 id="stories-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Five Stories, <em>one conversation</em>.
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
        <p className="mt-8 max-w-2xl text-[15.5px]">
          When she answers, reply yourself.{" "}
          <Link href="/inbox#talking" className="font-bold">
            What to say in the messages
          </Link>
        </p>
      </section>

      <section id="leave" aria-labelledby="leave-title" className="scroll-mt-6">
        <h2 id="leave-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Popular, and <em>not for you</em>.
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">These get attention. They also cost trust, so the checks above will flag the ones they recognise.</p>
        <ul className="mt-6 divide-y divide-[rgb(188_0_7/0.16)]">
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
