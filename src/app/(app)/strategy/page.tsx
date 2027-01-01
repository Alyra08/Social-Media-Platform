import { Chevron } from "@/components/chevron";
import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getAvaConfig } from "@/lib/ava";
import { getStrategy, strategyMeasures } from "@/lib/strategy";
import { COULD_GO_WRONG, YEAR_LIMIT, YEAR_QUESTIONS } from "@/lib/year-page";
import { saveYearPageAction } from "./actions";
import { ADMIRED, AVA_MARK_START, AVA_STRATEGY, currentPhase, DECISIONS, KEEP_GOING, KIND_LIMITS, KINDNESS, LATER, LEAD_IN, LISTEN_RULES, MONEY_RULES, MONTH_LOOP, MONTH_REVIEW, PHASES, PROFIT_PATH, RHYTHM, SAVED_LESSONS, SAVED_MAP, PREDICTIONS, STORIES_DAILY, TRENDS, YEAR_THREAD, type Phase } from "@/lib/strategy-plan";
import { PendingButton } from "../bank/pending-button";
import { strategyToAvaAction, toggleKindAction, toggleTaskAction } from "./actions";
import { MoneyCalculator } from "./money";
import { DailyCheck } from "./daily-check";
import { Views } from "./views";
import { getChecks } from "@/lib/alignment";
import { aiEnabled } from "@/lib/ai/client";

export const metadata: Metadata = { title: "Strategy" };
export const dynamic = "force-dynamic";

function Heading({ id, title, emphasis, children }: { id: string; title: string; emphasis: string; children?: React.ReactNode }) {
  const [a, b] = title.replace(/\.$/, "").split(emphasis);
  return (
    <div className="mb-6 max-w-3xl">
      <h2 id={id} className="text-[2rem] text-ink sm:text-[2.5rem]">
        {a}
        <em>{emphasis}</em>
        {b}
      </h2>
      {children && <p className="mt-2 text-[15.5px]">{children}</p>}
    </div>
  );
}

/** To do: a solid dot with a soft ring. Done: a full circle with a tick. */
function Tick({ action, on, label, canEdit }: { action: () => Promise<void>; on: boolean; label: string; canEdit: boolean }) {
  return (
    <form action={action}>
      <button role="checkbox" aria-checked={on} aria-label={label} disabled={!canEdit} className="flex h-11 w-11 cursor-pointer items-center justify-center disabled:cursor-default">
        <span aria-hidden className={`flex items-center justify-center rounded-full bg-signal text-[13px] font-bold text-white ring-signal/20 ${on ? "h-6 w-6" : "h-3.5 w-3.5 ring-[5px]"}`}>
          {on ? "✓" : ""}
        </span>
      </button>
    </form>
  );
}

function Tasks({ phase, done, canEdit }: { phase: Phase; done: Set<string>; canEdit: boolean }) {
  return (
    <ul className="divide-y divide-[rgb(188_0_7/0.2)]">
      {phase.tasks.map((t) => {
        const on = done.has(t.id);
        return (
          <li key={t.id} className="flex items-start gap-2 py-2">
            <Tick action={toggleTaskAction.bind(null, t.id, !on)} on={on} label={t.text} canEdit={canEdit} />
            <div className="min-w-0 flex-1 pt-2.5 text-[15.5px] leading-snug">
              <span className={on ? "line-through decoration-signal/60" : ""}>{t.text}</span>
              {t.href && !on && (
                <Link href={t.href} className="btn btn-primary mt-2 flex w-fit whitespace-nowrap">
                  {t.link} <Chevron />
                </Link>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** The month's question, the evidence behind it, and a care note for hard subjects. */
function Issue({ phase }: { phase: Phase }) {
  return (
    <div>
      <p className="label text-deepred">Ask her</p>
      <p className="mt-1 font-serif text-[1.55rem] font-medium leading-tight text-charcoal">{phase.question}</p>
      <p className="mt-3 text-[14.5px]">
        <strong>Also this month:</strong> {phase.themes.join(". ")}.
      </p>
      {phase.fact && (
        <p className="mt-3 text-[14.5px]">
          {phase.fact.text} <a href={phase.fact.href}>{phase.fact.source}</a>
        </p>
      )}
      {phase.care && (
        <p role="note" className="mt-4 rounded-[8px] bg-peachcream px-4 py-3 text-[14.5px] text-ink">
          <strong>Handle with care.</strong> Put support details on every post, and take personal stories into private messages.
        </p>
      )}
    </div>
  );
}

function Dates({ dates }: { dates: string[] }) {
  return (
    <ul className="space-y-2 text-[14.5px] leading-snug">
      {dates.map((d) => (
        <li key={d} className="flex gap-2">
          <span aria-hidden className="text-signal">✦</span>
          <span>{d}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function StrategyPage() {
  const user = await requireUser("viewer");
  const db = await getDb();
  const [s, m, ava, daily] = await Promise.all([getStrategy(db), strategyMeasures(db), getAvaConfig(db), getChecks(db)]);
  const done = new Set(s.done);
  const kind = new Set(s.kind);
  const canEdit = user.role !== "viewer";
  const isOwner = user.role === "owner";
  const phase = currentPhase(new Date());
  const doneIn = (p: Phase) => p.tasks.filter((t) => done.has(t.id)).length;
  const avaHasIt = ava.instructions.includes(AVA_STRATEGY);
  const avaHasOld = !avaHasIt && ava.instructions.includes(AVA_MARK_START);
  const focus = `${phase.title}: ${phase.aim} Question: ${phase.question} Subjects: ${phase.themes.join("; ")}.`;

  const measures: { label: string; value: string; note: string }[] = [
    { label: "Women you answered", value: String(m.replied), note: "Comments and messages, last 30 days" },
    { label: "Sent to a friend", value: m.sharesPer1000 === null ? "–" : String(m.sharesPer1000), note: "Shares for every 1,000 people reached, 30 days" },
    { label: "Kept for later", value: m.savesPer1000 === null ? "–" : String(m.savesPer1000), note: "Saves for every 1,000 people reached, 30 days" },
    { label: "Sunday note readers", value: m.readers.toLocaleString("en-AU"), note: `Aim for ${phase.readers.toLocaleString("en-AU")} by the end of ${phase.month}` },
    { label: "Came back to a circle", value: String(m.cameBack), note: m.attended ? `Of ${m.attended} who have booked a circle or event` : "Starts with your second circle, if you hold them" },
    { label: "Posts published", value: String(m.published), note: "Last 30 days. A post every day is about 30" },
  ];

  const toLookAt = daily.checks[0].findings.filter((f) => f.verdict !== "on-track" && !daily.status[f.id]).length;
  const glance = [
    { href: "#now", label: phase.month, value: `${doneIn(phase)} of ${phase.tasks.length} steps done` },
    { href: "#today", label: "Today's check", value: toLookAt ? `${toLookAt} to look at` : "All looked at" },
    { href: "#kind", label: "Kindness this week", value: `${KINDNESS.filter((k) => kind.has(k.id)).length} of ${KINDNESS.length} done` },
  ];

  return (
    <div>
      <PageHeader aligned eyebrow="Strategy" title="One real issue a month. Nobody faces it alone." emphasis="Nobody faces it alone." description="Your plan for January to December 2027, built on community, connection and what women are really dealing with." />
      <Views
        views={[
          {
            id: "now-view",
            label: "Now",
            sections: [["now","This month"],["today","What women want"],["week","Your week"],["kind","Kindness"]],
            body: (
              <>
                <ul aria-label="At a glance" className="grid gap-px overflow-hidden rounded-[22px] border border-[rgb(188_0_7/0.2)] bg-[rgb(188_0_7/0.2)] sm:grid-cols-3">
                  {glance.map((g) => (
                    <li key={g.href} className="bg-white">
                      <a href={g.href} className="flex h-full items-center gap-4 p-5 text-ink no-underline hover:bg-shell">
                        <span className="min-w-0 flex-1">
                          <span className="label block text-deepred">{g.label}</span>
                          <span className="mt-1.5 block font-serif text-[1.45rem] leading-tight lining-nums">{g.value}</span>
                        </span>
                        <Chevron />
                      </a>
                    </li>
                  ))}
                </ul>

                <section id="now" aria-labelledby="now-title" className="scroll-mt-6">
                  <Heading id="now-title" title={`${phase.month}: ${phase.title.charAt(0).toLowerCase()}${phase.title.slice(1)}.`} emphasis={`${phase.title.charAt(0).toLowerCase()}${phase.title.slice(1)}`}>
                    {phase.aim}
                  </Heading>
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
                    <div className="card">
                      <Issue phase={phase} />
                      <p className="mb-2 mt-6 text-[14px] font-bold">
                        {doneIn(phase)} of {phase.tasks.length} done
                      </p>
                      <Tasks phase={phase} done={done} canEdit={canEdit} />
                    </div>
                    <div className="space-y-6">
                      <div>
                        <h3 className="mb-3">Dates to plan for</h3>
                        <Dates dates={phase.dates} />
                      </div>
                      <Link href={`/bank?perWeek=7&weeks=4&focus=${encodeURIComponent(focus)}`} className="btn w-full">
                        Plan this month&apos;s posts
                      </Link>
                    </div>
                  </div>
                </section>

                <DailyCheck {...daily} canEdit={canEdit} canRun={isOwner && aiEnabled()} />

                <section id="week" aria-labelledby="week-title" className="scroll-mt-6">
                  <Heading id="week-title" title="A post every day, and a letter." emphasis="a letter">
                    Reels help new women find you. Carousels give them something to keep. Each day has its own subject, so you never start from a blank page. Spend 15 minutes a day replying: that&apos;s where the connection happens.
                  </Heading>
                  <ol className="grid gap-px overflow-hidden rounded-[22px] border border-[rgb(188_0_7/0.2)] bg-[rgb(188_0_7/0.2)] sm:grid-cols-2 xl:grid-cols-4">
                    {RHYTHM.map((r) => (
                      <li key={r.name} className="flex flex-col bg-white p-5">
                        <span className="text-[14px] font-bold">
                          {r.day} · {r.format}
                        </span>
                        <span className="mt-2 font-serif text-[1.55rem] font-medium leading-tight text-deepred">{r.name}</span>
                        <span className="mt-2 text-[14.5px] leading-snug">{r.what}</span>
                        <span className="mt-auto pt-4 text-[14px] font-bold">{r.job}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link href="/planner" className="btn btn-primary">
                      See every day in the Planner
                    </Link>
                    <Link href="/reels" className="btn">
                      Your next seven days
                    </Link>
                  </div>
                  <div className="mt-8 grid gap-8 lg:grid-cols-2">
                    {([["Three Stories a day", STORIES_DAILY], ["How to keep daily going", KEEP_GOING]] as const).map(([title, list]) => (
                      <div key={title}>
                        <h3 className="mb-3">{title}</h3>
                        <ul className="divide-y divide-[rgb(188_0_7/0.2)] text-[14.5px]">
                          {list.map(([t, what]) => (
                            <li key={t} className="py-2.5">
                              <strong className="text-ink">{t}.</strong> {what}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 grid gap-8 lg:grid-cols-2">
                    <div>
                      <h3 className="mb-3">On trend, without chasing trends</h3>
                      <Dates dates={TRENDS} />
                    </div>
                    <div>
                      <h3 className="mb-3">Keep some of it light</h3>
                      <p className="text-[14.5px]">Saturdays are for style, make-up, travel or something that made you laugh. Women who talk about hard things need somewhere to breathe too.</p>
                    </div>
                  </div>
                  <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                    {avaHasIt ? (
                      <p className="text-[15px]">
                        <strong>✓ Ava is following this strategy.</strong> Edit what she was told on <Link href="/ava">her page</Link>.
                      </p>
                    ) : (
                      isOwner && (
                        <>
                          <form action={strategyToAvaAction}>
                            <PendingButton busy="Telling Ava…">{avaHasOld ? "Give Ava the updated strategy" : "Give this strategy to Ava"}</PendingButton>
                          </form>
                          <p className="max-w-lg text-[14.5px]">She&apos;ll write to this week&apos;s rhythm and the care rules below. Your own instructions to her are kept.</p>
                        </>
                      )
                    )}
                  </div>
                </section>

                <section id="kind" aria-labelledby="kind-title" className="scroll-mt-6">
                  <Heading id="kind-title" title="Kindness is the strategy." emphasis="Kindness">
                    Clever marketing gets a woman&apos;s attention. Being known is why she stays. You already go first and tell the truth. This is the other half: how you treat her when she answers.
                  </Heading>
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
                    <div className="card">
                      <h3>Five small things, every week</h3>
                      <p className="mt-1 text-[14.5px]">They start fresh each Monday. Miss one and nothing breaks.</p>
                      <ul className="mt-2 divide-y divide-[rgb(188_0_7/0.2)]">
                        {KINDNESS.map((k) => {
                          const on = kind.has(k.id);
                          return (
                            <li key={k.id} className="flex items-start gap-2 py-2">
                              <Tick action={toggleKindAction.bind(null, k.id, !on)} on={on} label={k.name} canEdit={canEdit} />
                              <div className="min-w-0 flex-1 pt-2.5 text-[15.5px] leading-snug">
                                <p className="font-bold">{k.name}</p>
                                <p className="mt-0.5">
                                  {k.what}
                                  {k.href && (
                                    <Link href={k.href} className="btn btn-primary mt-2 flex w-fit whitespace-nowrap">
                                      {k.link} <Chevron />
                                    </Link>
                                  )}
                                </p>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div>
                      <h3 className="mb-3">So it stays kind to you too</h3>
                      <Dates dates={KIND_LIMITS} />
                    </div>
                  </div>

                  <details className="group mt-8 border-y border-[rgb(188_0_7/0.2)]">
                    <summary className="flex min-h-16 cursor-pointer list-none items-center gap-5 py-4 [&::-webkit-details-marker]:hidden">
                      <span className="flex-1 font-serif text-[1.4rem] font-medium leading-tight text-ink">What the artist you admire gets right</span>
                      <span aria-hidden className="text-deepred transition-transform group-open:rotate-180"><Chevron to="down" /></span>
                    </summary>
                    <div className="pb-8">
                  <p className="max-w-3xl text-[15.5px]">Her marketing is very good. You see something underneath it, and that part is worth learning from.</p>
                  <div className="mt-6 grid gap-8 lg:grid-cols-3">
                    {(["Her heart", "Her marketing", "Not for you"] as const).map((v) => (
                      <div key={v}>
                        <h4 className="border-b-2 border-signal pb-2 font-serif text-[1.45rem] font-medium">{v}</h4>
                        <ul className="mt-4 space-y-5">
                          {ADMIRED.filter((a) => a.verdict === v).map((a) => (
                            <li key={a.does}>
                              <p className="text-[14.5px] leading-snug">{a.does}</p>
                              <p className="mt-1 text-[15.5px] font-bold leading-snug">{a.sbf}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <p className="mt-6 max-w-3xl text-[14.5px]">
                    From reports on her <a href="https://time.com/3651775/behind-the-scenes-of-taylor-swifts-swiftmas-christmas-gift-extravaganza">gifts to fans</a>, <a href="https://www.cbsnews.com/news/taylor-swift-eras-tour-bonuses-100000-truck-drivers-crew/">thanks to her crew</a>, <a href="https://www.deloittedigital.com/us/en/insights/perspective/six-strategic-marketing-insights-taylor-swift.html">marketing</a> and <a href="https://npr.org/2025/10/17/nx-s1-5577115/is-taylor-swift-exploiting-her-fans">limited editions</a>. Nobody outside her life can prove what&apos;s in her heart, but there is <a href="https://pubmed.ncbi.nlm.nih.gov/9599440/">research on closeness</a>: it grows when someone shares how they feel and the other person responds.
                  </p>
                    </div>
                  </details>
                </section>
              </>
            ),
          },
          {
            id: "year-view",
            label: "The year",
            sections: [["thread","The year's theme"],["months","Twelve months"],["how","How each month works"],["page","Your year on a page"]],
            body: (
              <>
                <section aria-labelledby="purpose" className="rounded-[32px] bg-signal p-7 text-white sm:p-10">
                  <h2 id="purpose" className="max-w-3xl text-[2.1rem] leading-[1.08] text-white sm:text-[3rem]">
                    We make rooms where a woman finds out it <em className="text-gold!">isn&apos;t only her</em>
                  </h2>
                  <p className="mt-4 max-w-2xl text-[16.5px]">You can&apos;t heal someone for them. You can make the place where it gets easier: somewhere she&apos;s believed, somewhere she laughs, somewhere she&apos;s expected back.</p>
                  <div className="mt-8 border-t border-white/40 pt-6">
                    <p className="label text-white">Before you post anything, ask:</p>
                    <ol className="mt-3 grid gap-4 text-[16px] sm:grid-cols-3">
                      <li>Would one woman feel less alone reading this at 2 am?</li>
                      <li>Would she send it to the friend who needs it?</li>
                      <li>Is it true, and is it mine to tell?</li>
                    </ol>
                  </div>
                </section>

                <section id="thread" aria-labelledby="thread-title" className="scroll-mt-6 rounded-[28px] bg-peachcream p-7 sm:p-10">
                  <p className="label text-deepred">All through 2027</p>
                  <div className="mt-3">
                    <Heading id="thread-title" title={YEAR_THREAD.title} emphasis={YEAR_THREAD.emphasis}>
                      {YEAR_THREAD.text}
                    </Heading>
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <h3 className="mb-3">Sounds like us</h3>
                      <Dates dates={YEAR_THREAD.says} />
                    </div>
                    <div>
                      <h3 className="mb-3">Leave out</h3>
                      <p className="text-[14.5px]">{YEAR_THREAD.avoid.join(". ")}.</p>
                    </div>
                  </div>
                </section>

                <section id="months" aria-labelledby="months-title" className="scroll-mt-6">
                  <Heading id="months-title" title="Twelve months, twelve honest conversations." emphasis="twelve honest conversations">
                    If the community needs to talk about something else, follow them. The order can change.
                  </Heading>
                  <div className="border-t border-[rgb(188_0_7/0.2)]">
                    {PHASES.map((p, i) => (
                      <details key={p.key} open={i === 0 && phase.key === LEAD_IN.key} className="group border-b border-[rgb(188_0_7/0.2)]">
                        <summary className="flex min-h-16 cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-1 py-4 [&::-webkit-details-marker]:hidden">
                          <span className="label w-full text-deepred sm:w-24">{p.month}</span>
                          <span className="min-w-0 flex-1 font-serif text-[1.5rem] font-medium leading-tight">{p.title}</span>
                          <span className="text-[13.5px]">
                            {doneIn(p)} of {p.tasks.length}
                          </span>
                          <span aria-hidden className="text-deepred transition-transform group-open:rotate-180"><Chevron to="down" /></span>
                        </summary>
                        <div className="grid gap-6 pb-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
                          <div>
                            <p className="mb-4 text-[15.5px]">{p.aim}</p>
                            <Issue phase={p} />
                            <div className="h-3" />
                            <Tasks phase={p} done={done} canEdit={canEdit} />
                          </div>
                          <div>
                            <h3 className="mb-3">Dates to plan for</h3>
                            <Dates dates={p.dates} />
                          </div>
                        </div>
                      </details>
                    ))}
                  </div>
                </section>

                <section id="how" aria-labelledby="how-title" className="scroll-mt-6">
                  <Heading id="how-title" title="Ask, listen, help, gather." emphasis="listen">
                    Posting about an issue gets attention. Building community means the women end up talking to each other. Every month follows the same four steps.
                  </Heading>
                  <ol className="grid gap-px overflow-hidden rounded-[22px] border border-[rgb(188_0_7/0.2)] bg-[rgb(188_0_7/0.2)] sm:grid-cols-2 xl:grid-cols-4">
                    {MONTH_LOOP.map((x) => (
                      <li key={x.week} className="bg-white p-5">
                        <span className="label block text-deepred">{x.week}</span>
                        <span className="mt-2 block font-serif text-[1.55rem] font-medium leading-tight text-deepred">{x.name}</span>
                        <span className="mt-2 block text-[14.5px] leading-snug">{x.what}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-8 max-w-3xl">
                    <h3 className="mb-3">Before you ask a hard question</h3>
                    <Dates dates={LISTEN_RULES} />
                  </div>
                </section>

                <section id="page" aria-labelledby="page-title" className="scroll-mt-6">
                  <Heading id="page-title" title="Your year on a page" emphasis="on a page">
                    No resolutions and nothing to fix. Five short answers, for the days you forget why you started.
                  </Heading>
                  <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                    <form action={saveYearPageAction} className="space-y-6">
                      {YEAR_QUESTIONS.map((q) => (
                        <div key={q.id}>
                          <label htmlFor={`year-${q.id}`} className="block font-serif text-[1.4rem] font-medium leading-snug text-ink">
                            {q.q}
                          </label>
                          <p id={`year-${q.id}-hint`} className="mb-2 mt-0.5 text-[14.5px]">
                            {q.hint}
                          </p>
                          <textarea id={`year-${q.id}`} name={q.id} aria-describedby={`year-${q.id}-hint`} defaultValue={s.page[q.id] ?? ""} maxLength={YEAR_LIMIT} disabled={!isOwner} rows={2} className="textarea !min-h-[76px]" />
                        </div>
                      ))}
                      {isOwner && <button className="btn">Save my year</button>}
                    </form>
                    <div className="self-start rounded-[22px] bg-shell p-6 sm:p-8">
                      <h3 className="text-[1.6rem] font-medium">What could go wrong by June</h3>
                      <p className="mt-1 text-[14.5px]">Said kindly, and early enough to do something about it.</p>
                      <dl className="mt-5 space-y-4 text-[15px]">
                        {COULD_GO_WRONG.map((c) => (
                          <div key={c.risk}>
                            <dt className="font-bold text-ink">{c.risk}</dt>
                            <dd>{c.guard}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </section>
              </>
            ),
          },
          {
            id: "working-view",
            label: "Is it working",
            sections: [["measures","Is she less alone"],["review","The last Sunday"]],
            body: (
              <>
                <section id="measures" aria-labelledby="measures-title" className="scroll-mt-6">
                  <Heading id="measures-title" title="Is she less alone?" emphasis="less alone">
                    Followers and likes aren&apos;t here on purpose. The first number matters most: a woman spoke, and someone answered.
                  </Heading>
                  <dl className="grid gap-px overflow-hidden rounded-[22px] border border-[rgb(188_0_7/0.2)] bg-[rgb(188_0_7/0.2)] sm:grid-cols-2 xl:grid-cols-3">
                    {measures.map((x) => (
                      <div key={x.label} className="flex flex-col bg-white p-5">
                        <dt className="text-[14.5px] font-bold">{x.label}</dt>
                        <dd className="mt-1">
                          <span className="kpi block text-[2.6rem] lining-nums">{x.value}</span>
                          <span className="mt-1 block text-[14px]">{x.note}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-4 max-w-3xl text-[14.5px]">Real activity only: test and sample data isn&apos;t counted, so these start near zero. The reader numbers are targets to steer by, not predictions.</p>
                  <div id="review" className="mt-10 scroll-mt-6">
                    <h3 className="mb-1">The last Sunday of the month</h3>
                    <p className="mb-3 max-w-3xl text-[14.5px]">Half an hour, six questions, and one small decision from each.</p>
                    <ol className="divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
                      {MONTH_REVIEW.map((r) => (
                        <li key={r.q} className="grid items-center gap-x-10 py-2 text-[15px] md:grid-cols-[1fr_1fr_12rem]">
                          <strong className="text-ink">{r.q}</strong>
                          <span>{r.do}</span>
                          <Link href={r.href} className="inline-flex min-h-11 items-center text-[14px] font-bold">
                            {r.link}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </div>
                </section>
              </>
            ),
          },
          {
            id: "kept-view",
            label: "Kept ideas",
            sections: [["later","Later"],["predictions","2027 predictions"],["saved","Your saved posts"]],
            body: (
              <>
                <section id="later" aria-labelledby="later-title" className="scroll-mt-6">
                  <Heading id="later-title" title="Later, if they ask for it." emphasis="if they ask for it">
                    None of this is in your twelve months. It&apos;s here so the ideas aren&apos;t lost, and there&apos;s no date on any of it.
                  </Heading>
                  <h3 className="mb-3">How this can become profitable</h3>
                  <ol className="mb-4 grid gap-6 md:grid-cols-3">
                    {PROFIT_PATH.map((x, i) => (
                      <li key={x.name} className="border-t-2 border-signal pt-3">
                        <p className="text-[16px] font-bold">
                          {i + 1}. {x.name}
                        </p>
                        <p className="mt-1 text-[15px]">{x.what}</p>
                      </li>
                    ))}
                  </ol>
                  <p className="mb-10 max-w-3xl text-[15px]">
                    <strong>To be plain about it:</strong> with nothing for sale, the twelve months build trust and not income. Profit starts when you choose to add something paid.
                  </p>
                  <h3 className="mb-4">Ideas you&apos;re keeping</h3>
                  <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                    {LATER.map((l) => (
                      <div key={l.name}>
                        <dt className="font-serif text-[1.45rem] font-medium leading-tight">{l.name}</dt>
                        <dd className="mt-1 text-[15px]">{l.when}</dd>
                      </div>
                    ))}
                  </dl>
                  <details className="group mt-8 border-y border-[rgb(188_0_7/0.2)]">
                    <summary className="flex min-h-16 cursor-pointer list-none items-center gap-5 py-4 [&::-webkit-details-marker]:hidden">
                      <span className="flex-1 text-[16px] font-bold">Money: six rules and a calculator for when you&apos;re ready</span>
                      <span aria-hidden className="text-deepred transition-transform group-open:rotate-180"><Chevron to="down" /></span>
                    </summary>
                    <div className="pb-8">
                      <ul className="mb-8 max-w-3xl space-y-3 text-[15.5px] leading-snug">
                        {MONEY_RULES.map((r) => (
                          <li key={r} className="flex gap-3">
                            <span aria-hidden className="text-signal">✦</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                      <MoneyCalculator initial={s.money} isExample={s.isExample} canSave={isOwner} />
                    </div>
                  </details>
                  <h3 className="mb-3 mt-10">Two things only you can decide</h3>
                  <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                    {DECISIONS.map((d) => (
                      <div key={d.q}>
                        <dt className="text-[16px] font-bold">{d.q}</dt>
                        <dd className="mt-1 text-[15px]">{d.note}</dd>
                      </div>
                    ))}
                  </dl>
                </section>

                <section id="predictions" aria-labelledby="predictions-title" className="scroll-mt-6">
                  <Heading id="predictions-title" title="The 2027 predictions, checked against you" emphasis="checked against you">
                    From a magazine&apos;s list you saved. Four you already do, two to do more of, two to leave for now or for good.
                  </Heading>
                    <ul className="mt-4 grid gap-x-12 md:grid-cols-2">
                      {PREDICTIONS.map((p) => (
                        <li key={p.name} className="border-t border-[rgb(188_0_7/0.2)] py-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-serif text-[1.35rem] font-medium leading-tight text-ink">{p.name}</span>
                            <span className="pill">{p.fit}</span>
                          </div>
                          <p className="mt-2 text-[14.5px] leading-snug">{p.ours}</p>
                          {(p.proof || p.link) && (
                            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                              {p.link && (
                                <Link href={p.link.href} className="font-bold">
                                  {p.link.label}
                                </Link>
                              )}
                              {p.proof && (
                                <a href={p.proof.href} target="_blank" rel="noreferrer" className="text-charcoal">
                                  {p.proof.label}
                                </a>
                              )}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                </section>

                <section id="saved" aria-labelledby="saved-title" className="scroll-mt-6">
                  <Heading id="saved-title" title="What your saved posts got right." emphasis="got right">
                    I checked each idea against your brand brief. Most of it fits. Some of it is good marketing and wrong for you.
                  </Heading>
                  <div className="grid gap-8 lg:grid-cols-3">
                    {(["Keep", "Change", "Leave"] as const).map((v) => (
                      <div key={v}>
                        <h3 className="border-b-2 border-signal pb-2 text-[1.6rem]">{v}</h3>
                        <ul className="mt-4 space-y-5">
                          {SAVED_LESSONS.filter((l) => l.verdict === v).map((l) => (
                            <li key={l.idea}>
                              <p className="text-[15.5px] font-bold leading-snug">{l.idea}</p>
                              <p className="mt-1 text-[14.5px] leading-snug">{l.why}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <h3 className="mb-1 mt-12">Where each one went</h3>
                  <p className="mb-3 max-w-3xl text-[14.5px]">All {SAVED_MAP.reduce((a, m) => a + m.images, 0)} images you shared, rewritten in your voice.</p>
                  <ul className="divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
                    {SAVED_MAP.map((m) => (
                      <li key={m.from} className="grid gap-x-10 gap-y-1 py-3 text-[14.5px] md:grid-cols-[15rem_minmax(0,1fr)_15rem]">
                        <span>
                          <strong className="block text-[15px] text-ink">{m.from}</strong>
                          {m.images ? `${m.images} ${m.images === 1 ? "image" : "images"}` : "A Reel"}
                        </span>
                        <span className="flex flex-wrap items-start gap-x-5">
                          {m.kept.map((k) => (
                            <Link key={k.label} href={k.href} className="inline-flex min-h-9 items-center font-bold">
                              {k.label}
                            </Link>
                          ))}
                        </span>
                        <span>{m.left && <><strong className="text-ink">Left out:</strong> {m.left}</>}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-10 rounded-[22px] border border-[rgb(188_0_7/0.2)] p-6 text-[14.5px]">
                    <h3 className="mb-2">What the research does and doesn&apos;t show</h3>
                    <ul className="max-w-3xl space-y-2">
                      <li>
                        Three to five posts a week is where <a href="https://buffer.com/resources/how-often-to-post-on-instagram/">Buffer&apos;s study of Instagram accounts</a> found the best balance of reach and effort. The same company found <a href="https://buffer.com/resources/state-of-social-media-engagement/">Reels reach more people and carousels get more response</a>.
                      </li>
                      <li>
                        Shares help posts reach women who don&apos;t follow you yet, according to <a href="https://buffer.com/resources/instagram-algorithms/">guides quoting Instagram&apos;s head</a>.
                      </li>
                      <li>
                        Circle listings around Brisbane ran from about $20 to $55 a seat, for example <a href="https://bookwhen.com/circleswitholga">these circles at $40 and $55</a>. That&apos;s a handful of listings, not a survey.
                      </li>
                      <li>
                        GST registration starts at <a href="https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/registering-for-gst">$75,000 in turnover over 12 months</a>.
                      </li>
                      <li>
                        Reviews of online programmes haven&apos;t shown that they reliably reduce loneliness. <a href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10737572/">One study of older adults</a> linked taking part, rather than watching, with feeling less lonely. That&apos;s why this plan counts replies and not views.
                      </li>
                    </ul>
                  </div>
                </section>
              </>
            ),
          },
        ]}
      />
    </div>
  );
}
