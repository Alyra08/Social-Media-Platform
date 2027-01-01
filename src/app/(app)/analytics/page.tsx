import { CountUp } from "@/components/motion";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { reports } from "@/db/schema";
import { Empty, PlatformMark } from "@/components/ui";
import { Columns, Donut, Heatmap, LiveRefresh, TableView } from "@/components/charts";
import { fmt, SERIES, SERIES_EDGE, type Fmt } from "@/lib/chart-format";
import { CATEGORY_LABELS } from "@/lib/brand/brief";
import { postPerformance } from "@/lib/analytics";
import { dashboard } from "@/lib/analytics-dashboard";
import { byTopic, lastSeven, MIN_POSTS, standouts, SUNDAY_MIN } from "@/lib/reels";
import { requireUser } from "@/lib/auth";
import { formatBrisbane } from "@/lib/scheduling";
import { generateReportAction } from "../actions";
import { loadTestDataAction, syncNowAction } from "../plugins/actions";
import { Change, Explorer } from "./explorer";

export const dynamic = "force-dynamic";

const card = "rounded-[28px] bg-white shadow-card ring-1 ring-inset ring-[rgb(188_0_7/0.2)]";
const hair = "rgb(59 42 48 / 0.07)";
const PERIODS = [7, 30, 90];
const SECTIONS = [
  ["audience", "Audience"],
  ["content", "Content and timing"],
  ["paid", "Paid"],
  ["website", "Website"],
  ["reports", "Reports"],
] as const;

function SectionHead({ id, n, title, em, note }: { id: string; n: string; title: string; em: string; note?: string }) {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-1 pt-4">
      <span className="font-serif text-[1.05rem] italic text-deepred lining-nums">{n}</span>
      <h2 id={id} className="scroll-mt-28 text-[2rem] font-medium leading-none text-ink sm:text-[2.4rem]">
        {title} <em className="text-deepred">{em}</em>
      </h2>
      <span aria-hidden className="mb-2 hidden h-px flex-1 sm:block" style={{ background: "rgb(188 0 7 / 0.2)" }} />
      {note && <p className="w-full text-[14px] text-charcoal sm:w-auto">{note}</p>}
    </div>
  );
}

function Panel({ title, hint, children, className = "", action }: { title: string; hint?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`${card} min-w-0 p-5 sm:p-7 ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h3 className="label text-deepred">{title}</h3>
          {hint && <p className="mt-1 text-[12.5px] text-charcoal">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A Stripe-style strip: numbers separated by hairlines inside one card. */
function Strip({ items }: { items: { label: string; value: string; change?: React.ReactNode; sub?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-px lg:grid-cols-4" style={{ background: hair }}>
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-1.5 bg-white px-5 py-5 sm:px-6">
          <span className="label text-deepred">{it.label}</span>
          <span className="text-[1.5rem] font-bold leading-none text-ink lining-nums tabular-nums sm:text-[1.7rem]">
            <CountUp value={it.value} />
          </span>
          <span className="flex min-h-[22px] flex-wrap items-center gap-1.5 text-[12px] text-charcoal">
            {it.change}
            {it.sub}
          </span>
        </div>
      ))}
    </div>
  );
}

function Bars({ data, label, color = SERIES[3] }: { data: Record<string, number>; label: string; color?: string }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = Math.max(...rows.map((r) => r[1]), 1);
  return (
    <div>
      <ul className="space-y-3" aria-label={label}>
        {rows.map(([k, v]) => (
          <li key={k} className="text-[13px]">
            <span className="mb-1 flex justify-between gap-2">
              <span className="truncate text-ink">{k}</span>
              <span className="font-semibold text-ink lining-nums">{v.toFixed(0)}%</span>
            </span>
            <span className="block h-1.5 rounded-full" style={{ background: "rgb(235 65 123 / 0.08)" }}>
              <span className="block h-1.5 rounded-full" style={{ width: `${(v / max) * 100}%`, background: color }} />
            </span>
          </li>
        ))}
      </ul>
      <TableView head={[label, "Share"]} rows={rows.map(([k, v]) => [k, `${v.toFixed(1)}%`])} />
    </div>
  );
}

function Nudge({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className={`${card} flex flex-wrap items-center justify-between gap-4 p-6`}>
      <p className="max-w-2xl text-[14.5px]">{text}</p>
      <Link href={href} className="btn btn-sm">
        {cta}
      </Link>
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string; test?: string }> }) {
  const me = await requireUser("viewer");
  const sp = await searchParams;
  const days = PERIODS.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const db = await getDb();
  const [d, reps] = await Promise.all([dashboard(db, { days, forceTest: sp.test === "1" }), db.select().from(reports).orderBy(desc(reports.createdAt)).limit(12)]);
  const asOf = new Date();
  const recent = await postPerformance(db, new Date(asOf.getTime() - 120 * 86400_000), asOf, d.mode === "test");
  const working = standouts(recent);
  const topics = byTopic(recent);
  const sunday = lastSeven(recent);
  const tallest = Math.max(1, ...(sunday?.posts.map((p) => p.kept) ?? []));
  const cur = d.paid?.currency ?? "AUD";
  const totalSent = d.sentiment.positive + d.sentiment.neutral + d.sentiment.negative;
  const ch = (now: number, prev: number | undefined | null, format: Fmt = "int", goodWhenDown = false) => <Change now={now} prev={prev ?? null} format={format} goodWhenDown={goodWhenDown} />;

  return (
    <div className="space-y-10">
      {/* Masthead */}
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="label text-deepred">Analytics</p>
          <h1 className="mt-2 text-[2.6rem] font-medium leading-[1.02] text-ink sm:text-[3.4rem]">
            How the work is <em className="text-deepred">landing</em>
          </h1>
          <p className="mt-3 text-[15px]">
            Every platform, paid campaign and website visit in one place
            {d.mode !== "empty" && (
              <>
                {" "}
                · <span className="font-semibold text-ink lining-nums">{d.range}</span>
              </>
            )}
            .
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LiveRefresh syncedAt={d.syncedAt} />
          <form action={syncNowAction}>
            <button className="btn btn-sm">Sync now</button>
          </form>
          <a href={`/api/analytics/export?days=${days}${d.mode === "test" ? "&test=1" : ""}`} className="btn btn-sm">
            Export CSV
          </a>
          <Link href="/plugins" className="btn btn-primary btn-sm">
            Plug-ins
          </Link>
        </div>
      </header>

      {/* Controls stay in view while scrolling */}
      <div className="sticky top-0 z-20 -mx-2 rounded-[22px] bg-page/85 px-2 py-2 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Period" className="segmented segmented-sm">
            {PERIODS.map((p) => (
              <Link key={p} href={`/analytics?days=${p}${sp.test === "1" ? "&test=1" : ""}`} aria-current={days === p ? "page" : undefined} className="seg">
                {p} days
              </Link>
            ))}
          </nav>
          {d.mode !== "empty" && (
            <nav aria-label="Sections" className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1 text-[13px] font-semibold">
              {SECTIONS.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="shrink-0 rounded-[10px] px-3 py-1.5 text-ink no-underline hover:bg-shell">
                  {label}
                </a>
              ))}
            </nav>
          )}
          {d.mode === "test" && <span className="rounded-[8px] bg-ink px-3 py-1 text-[12px] font-bold text-white">Test data, not real results</span>}
        </div>
      </div>

      {d.mode === "empty" ? (
        <div className={`${card} p-10 text-center`}>
          <p className="font-serif text-[2.2rem] font-medium text-ink">
            No numbers <em className="text-deepred">yet</em>.
          </p>
          <p className="mx-auto mt-2 max-w-xl text-[15px]">Plug in your social accounts, ads accounts and Google Analytics and results start flowing in on the next sync. Nothing here is ever estimated or made up.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href="/plugins" className="btn btn-primary">
              Go to Plug-ins
            </Link>
            {me.role === "owner" && (
              <form action={loadTestDataAction}>
                <button className="btn">Preview with test data</button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Hero: pick a number, see its story */}
          <Explorer kpis={d.kpis} series={d.series} days={days} />

          {/* What stands out */}
          {d.highlights.length > 0 && (
            <section aria-labelledby="standout" className="relative overflow-hidden rounded-[28px] bg-ink text-white">
              <span aria-hidden className="absolute inset-x-0 top-0 flex h-[3px]">
                <span className="flex-1 bg-signal" />
                <span className="flex-1 bg-hot" />
                <span className="flex-1 bg-rose" />
                <span className="flex-1 bg-gold" />
              </span>
              <div className="px-6 pb-2 pt-7 sm:px-8">
                <h2 id="standout" className="text-[1.7rem] font-medium leading-none text-white">
                  What <em className="text-gold">stands out</em>
                </h2>
              </div>
              <ul className={`grid gap-px ${d.highlights.length === 3 ? "sm:grid-cols-3" : d.highlights.length === 1 ? "" : "sm:grid-cols-2"} ${d.highlights.length === 4 ? "xl:grid-cols-4" : ""}`} style={{ background: "rgb(255 255 255 / 0.08)" }}>
                {d.highlights.map((h) => (
                  <li key={h.label} className="bg-ink px-6 py-6 sm:px-8">
                    <p className="label text-[10.5px] text-blush/80">{h.label}</p>
                    <p className="mt-2 font-serif text-[1.45rem] font-medium leading-snug text-white lining-nums">{h.value}</p>
                    <p className="mt-1.5 text-[13px] text-white/65">{h.detail}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 01 Audience */}
          <section aria-labelledby="audience" className="space-y-5">
            <SectionHead id="audience" n="01" title="Your" em="audience" note="Who follows, how fast it grows and how people feel." />
            <div className="grid gap-5 xl:grid-cols-12">
              <Panel title="Audience growth" hint="Net new followers each month, last 6 months" className="xl:col-span-7">
                <Columns data={d.months.map((m) => ({ label: m.label, value: m.value }))} label="Net new followers" height={220} />
              </Panel>
              <Panel title="Sentiment" hint={`Comments and messages, last ${days} days`} className="xl:col-span-5">
                {totalSent === 0 ? (
                  <p className="text-[14px]">No comments or messages in this period yet. Sentiment comes from the community inbox.</p>
                ) : (
                  <Donut
                    label="Audience sentiment"
                    centre={String(totalSent)}
                    parts={[
                      { label: "Positive", value: d.sentiment.positive, color: SERIES[3] },
                      { label: "Neutral", value: d.sentiment.neutral, color: "#FAC6D4" },
                      { label: "Negative", value: d.sentiment.negative, color: SERIES[0] },
                    ]}
                  />
                )}
              </Panel>
            </div>
            {d.audience ? (
              <section className={`${card} overflow-hidden`} aria-label="Who they are">
                <div className="px-5 pt-6 sm:px-7">
                  <h3 className="label text-deepred">Who they are</h3>
                  <p className="mt-1 text-[12.5px] text-charcoal">Share of followers, latest snapshot from each connected account</p>
                </div>
                <div className="mt-4 grid gap-px sm:grid-cols-2 xl:grid-cols-4" style={{ background: hair }}>
                  {(
                    [
                      ["Age", d.audience.age],
                      ["Gender", d.audience.gender],
                      ["Top cities", d.audience.cities],
                      ["Top countries", d.audience.countries],
                    ] as const
                  ).map(([t, data]) => (
                    <div key={t} className="bg-white px-5 py-5 sm:px-7">
                      <p className="label mb-3 text-deepred">{t}</p>
                      <Bars data={data} label={t} />
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <Nudge text="Connect Instagram or Facebook to see age, gender, cities and countries of your followers." href="/plugins" cta="Plug in an account" />
            )}
          </section>

          {/* 02 Content and timing */}
          <section aria-labelledby="content" className="space-y-5">
            <SectionHead id="content" n="02" title="Content and" em="timing" note={`${d.postCount} posts with results in the last ${days} days.`} />
            <div className="grid gap-5 xl:grid-cols-12">
              <Panel title="Best time to post" hint="Average engagement rate by day and time posted (Brisbane), last 4 months" className="xl:col-span-7">
                <Heatmap rows={d.heat} label="Engagement rate by day and time posted" />
              </Panel>
              <Panel title="When followers are online" hint="Share of followers active each hour (Brisbane)" className="xl:col-span-5">
                {d.audience?.activeHours ? (
                  <Columns data={d.audience.activeHours.map((v, h) => ({ label: h % 6 === 0 ? `${h === 0 ? 12 : h > 12 ? h - 12 : h}${h < 12 ? "am" : "pm"}` : "", value: v }))} label="Followers online" highlightLast={false} height={230} />
                ) : (
                  <p className="text-[14px]">Appears once Instagram is connected and the account has 100 or more followers.</p>
                )}
              </Panel>
            </div>
            <div className="grid gap-5 xl:grid-cols-12">
              <Panel title="Top posts" hint={`By engagement rate, last ${days} days`} className="xl:col-span-7">
                {d.topPosts.length === 0 ? (
                  <p className="text-[14px]">No published posts with results in this period.</p>
                ) : (
                  <ol className="space-y-1">
                    {d.topPosts.map((p, i) => {
                      const top = d.topPosts[0].engagementRate || 1;
                      return (
                        <li key={p.postId} className="grid grid-cols-[2rem_1fr_auto] items-center gap-x-4 rounded-[16px] px-2 py-3 hover:bg-shell">
                          <span className="font-serif text-[1.6rem] italic leading-none text-deepred lining-nums">{i + 1}</span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-ink">
                              {p.liveUrl ? (
                                <a href={p.liveUrl} target="_blank" rel="noreferrer" className="text-ink">
                                  {p.hook}
                                </a>
                              ) : (
                                p.hook
                              )}
                            </span>
                            <span className="text-[12px] text-charcoal">
                              <PlatformMark platform={p.platform} /> · {p.publishedAt ? formatBrisbane(p.publishedAt) : ""} · {fmt(p.reach)} reach · {fmt(p.saves)} saves
                            </span>
                            <span className="mt-1.5 block h-1 rounded-full" style={{ background: "rgb(188 0 7 / 0.2)" }}>
                              <span className="block h-1 rounded-full" style={{ width: `${(p.engagementRate / top) * 100}%`, background: SERIES[0] }} />
                            </span>
                          </span>
                          <span className="text-right text-[1.05rem] font-bold text-ink lining-nums">{fmt(p.engagementRate, "pct")}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Panel>
              <Panel title="Engagement by day posted" hint={`Engagement rate, last ${days} days`} className="xl:col-span-5">
                <Columns data={d.byWeekday.map((w) => ({ label: w.label, value: w.value, note: `${w.n} ${w.n === 1 ? "post" : "posts"}` }))} format="pct" label="Engagement rate" highlightLast={false} height={300} />
              </Panel>
            </div>
            <div id="sunday" className="scroll-mt-28">
              <Panel title="Ten minutes on Sunday" hint="Your last seven posts: shares and saves for every 1,000 people reached">
                {!sunday ? (
                  <p className="text-[14px]">This starts once {SUNDAY_MIN} published posts have results.</p>
                ) : (
                  <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                    <ol className="space-y-3.5">
                      {sunday.posts.map((p) => (
                        <li key={p.postId} className="text-[14px]">
                          <span className="mb-1 flex items-baseline justify-between gap-4">
                            <span className={`min-w-0 truncate ${p.best ? "font-bold text-ink" : ""}`} title={p.hook}>
                              {p.hook}
                            </span>
                            <span className="shrink-0 font-bold text-ink lining-nums">
                              {p.kept}
                              {p.best && <span className="sr-only"> (one of the strongest)</span>}
                            </span>
                          </span>
                          <span aria-hidden className="block h-2 rounded-[3px] bg-shell">
                            <span className={`block h-2 rounded-[3px] ${p.best ? "bg-signal" : "bg-blush"}`} style={{ width: `${Math.max(1, (p.kept / tallest) * 100)}%` }} />
                          </span>
                        </li>
                      ))}
                    </ol>
                    <div>
                      <h4 className="font-serif text-[1.5rem] font-medium leading-tight text-ink">For the week ahead</h4>
                      <dl className="mt-4 space-y-4 text-[14.5px]">
                        <div>
                          <dt className="font-bold text-ink">Make another</dt>
                          <dd>Women kept “{sunday.best.hook}” most. Say the next part of it.</dd>
                        </div>
                        {sunday.quiet && (
                          <div>
                            <dt className="font-bold text-ink">Give one a rest</dt>
                            <dd>“{sunday.quiet.hook}” was the quietest. Leave it for now, unless it needed saying. Hard subjects are often read and not shared.</dd>
                          </div>
                        )}
                        <div>
                          <dt className="font-bold text-ink">Answer someone</dt>
                          <dd>Before you plan anything, reply to one woman you missed.</dd>
                        </div>
                      </dl>
                      <Link href="/reels#week" className="mt-3 inline-flex min-h-11 items-center text-[14px] font-bold">
                        Plan the week
                      </Link>
                    </div>
                  </div>
                )}
              </Panel>
            </div>
            <div id="working" className="scroll-mt-28">
              <Panel title="Sent and saved more than usual" hint="Shares and saves for each person reached, compared with your own middle post. Last 4 months">
                {working === null ? (
                  <p className="text-[14px]">This needs at least {MIN_POSTS} published posts with results, so it compares you with yourself and nobody else.</p>
                ) : working.length === 0 ? (
                  <p className="text-[14px]">Nothing stands far above the rest yet. Keep going with what your women answer.</p>
                ) : (
                  <ol className="divide-y divide-[rgb(188_0_7/0.2)]">
                    {working.map((p) => (
                      <li key={p.postId} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4 first:pt-0 last:pb-0">
                        <span className="w-24 shrink-0 font-bold text-ink lining-nums">{p.times} times</span>
                        <span className="min-w-0 flex-1 basis-64">
                          <span className="block font-semibold text-ink">{p.hook}</span>
                          <span className="text-[13.5px]">
                            <PlatformMark platform={p.platform} /> · {fmt(p.shares)} shares · {fmt(p.saves)} saves{p.shape ? ` · starts with "${p.shape.name}"` : ""}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                <Link href="/reels#starts" className="mt-4 inline-flex min-h-11 items-center text-[14px] font-bold">
                  Start another one the same way
                </Link>
              </Panel>
            </div>
            <div id="topics" className="scroll-mt-28">
              <Panel title="Which subjects she keeps" hint="Shares and saves for every 1,000 people reached. Last 4 months">
                {topics === null ? (
                  <p className="text-[14px]">This needs two subjects with at least two published posts each.</p>
                ) : (
                  <table className="w-full text-left text-[14px]">
                    <thead>
                      <tr className="text-[12px] text-charcoal" style={{ borderBottom: `1px solid ${hair}` }}>
                        {["Subject", "Posts", "Reach", "Sent and saved"].map((h, i) => (
                          <th key={h} className={`pb-3 font-semibold ${i ? "pl-3 text-right" : ""}`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="lining-nums">
                      {topics.map((t) => (
                        <tr key={t.topic} style={{ borderBottom: `1px solid ${hair}` }}>
                          <td className="py-3 font-semibold text-ink">{CATEGORY_LABELS[t.topic] ?? t.topic}</td>
                          <td className="py-3 pl-3 text-right">{t.posts}</td>
                          <td className="py-3 pl-3 text-right">{fmt(t.reach)}</td>
                          <td className="py-3 pl-3 text-right font-bold text-ink">{t.sent}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Panel>
            </div>
            <Panel title="Platforms side by side" hint={`Last ${days} days`}>
              {d.platformRows.length === 0 ? (
                <p className="text-[14px]">No platform results yet.</p>
              ) : (
                <div className="-mx-2 overflow-x-auto px-2">
                  <table className="w-full min-w-[720px] text-left text-[14px]">
                    <thead>
                      <tr className="text-[12px] text-charcoal" style={{ borderBottom: `1px solid ${hair}` }}>
                        {["Platform", "Followers", "Net new", "Reach", "Engagements", "Eng. rate", "Posts", "Ad spend"].map((h, i) => (
                          <th key={h} className={`pb-3 pr-3 font-semibold ${i ? "text-right" : ""}`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {d.platformRows.map((p, i) => (
                        <tr key={p.platform} style={{ borderBottom: `1px solid ${hair}` }} className="last:border-0">
                          <td className="py-3.5 pr-3">
                            <span className="flex items-center gap-2.5 font-semibold text-ink">
                              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: SERIES[i % SERIES.length], boxShadow: SERIES_EDGE }} />
                              <PlatformMark platform={p.platform} />
                            </span>
                          </td>
                          <td className="py-3.5 pr-3 text-right lining-nums">{fmt(p.followers)}</td>
                          <td className={`py-3.5 pr-3 text-right lining-nums ${p.net < 0 ? "text-deepred" : ""}`}>{`${p.net >= 0 ? "+" : ""}${fmt(p.net)}`}</td>
                          <td className="py-3.5 pr-3 text-right lining-nums">{fmt(p.reach)}</td>
                          <td className="py-3.5 pr-3 text-right lining-nums">{fmt(p.engagements)}</td>
                          <td className="py-3.5 pr-3 text-right font-semibold text-ink lining-nums">{p.posts ? fmt(p.rate, "pct") : "–"}</td>
                          <td className="py-3.5 pr-3 text-right lining-nums">{p.posts}</td>
                          <td className="py-3.5 text-right lining-nums">{p.spend ? fmt(p.spend, "money", cur) : "–"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </section>

          {/* 03 Paid */}
          <section aria-labelledby="paid" className="space-y-5">
            <SectionHead id="paid" n="03" title="Paid" em="advertising" note="What the ad spend is buying." />
            {!d.paid ? (
              <Nudge text="No ad results yet. Plug in your Meta ad account (Facebook and Instagram ads) and the others you use, and spend, cost per result and return on ad spend appear here." href="/plugins" cta="Plug in an ads account" />
            ) : (
              <>
                <section className={`${card} overflow-hidden`} aria-label="Paid results">
                  <Strip
                    items={[
                      { label: "Spend", value: fmt(d.paid.now.spend, "money", cur), change: ch(d.paid.now.spend, d.paid.prev?.spend) },
                      { label: "Return on ad spend", value: d.paid.now.value ? fmt(d.paid.now.roas, "ratio") : "–", change: d.paid.prev?.value ? ch(d.paid.now.roas, d.paid.prev.roas) : undefined },
                      { label: "Results", value: fmt(d.paid.now.conversions), change: ch(d.paid.now.conversions, d.paid.prev?.conversions) },
                      { label: "Cost per result", value: d.paid.now.conversions ? fmt(d.paid.now.cpa, "money", cur) : "–", change: d.paid.prev?.conversions ? ch(d.paid.now.cpa, d.paid.prev.cpa, "int", true) : undefined },
                      { label: "Click-through rate", value: fmt(d.paid.now.ctr, "pct"), change: d.paid.prev ? ch(d.paid.now.ctr, d.paid.prev.ctr, "pct") : undefined },
                      { label: "Cost per click", value: d.paid.now.clicks ? fmt(d.paid.now.cpc, "money", cur) : "–", change: d.paid.prev?.clicks ? ch(d.paid.now.cpc, d.paid.prev.cpc, "int", true) : undefined },
                      { label: "Cost per 1,000 views", value: fmt(d.paid.now.cpm, "money", cur), change: d.paid.prev ? ch(d.paid.now.cpm, d.paid.prev.cpm, "int", true) : undefined },
                      { label: "Leads", value: fmt(d.paid.now.leads), sub: d.paid.now.leads ? `${fmt(d.paid.now.cpl, "money", cur)} per lead` : undefined },
                    ]}
                  />
                </section>
                <div className="grid gap-5 2xl:grid-cols-12">
                  <Panel title="Daily spend" hint={`Last ${Math.min(14, days)} days`} className="2xl:col-span-5">
                    <Columns data={d.paid.spendDaily.slice(-14)} format="money" label="Spend" highlightLast={false} />
                  </Panel>
                  <Panel title="Campaigns" hint={`Frequency ${d.paid.now.frequency.toFixed(1)} · reach ${fmt(d.paid.now.reach)}`} className="2xl:col-span-7">
                    <div className="-mx-2 overflow-x-auto px-2">
                      <table className="w-full min-w-[600px] text-left text-[13.5px]">
                        <thead>
                          <tr className="text-[12px] text-charcoal" style={{ borderBottom: `1px solid ${hair}` }}>
                            {["Campaign", "Spend", "Results", "Cost/result", "CTR", "ROAS"].map((h, i) => (
                              <th key={h} className={`pb-3 pr-3 font-semibold ${i ? "text-right" : ""}`}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {d.paid.campaigns.map((c) => (
                            <tr key={c.id} style={{ borderBottom: `1px solid ${hair}` }}>
                              <td className="py-3 pr-3">
                                <span className="block font-semibold text-ink">{c.name}</span>
                                <span className="text-[11.5px] text-charcoal">
                                  {c.platform === "meta" ? "Meta" : c.platform} · {(c.objective ?? "").replace(/^OUTCOME_/, "").toLowerCase()}
                                </span>
                              </td>
                              <td className="py-3 pr-3 text-right lining-nums">{fmt(c.spend, "money", cur)}</td>
                              <td className="py-3 pr-3 text-right lining-nums">{fmt(c.conversions)}</td>
                              <td className="py-3 pr-3 text-right lining-nums">{c.conversions ? fmt(c.cpa, "money", cur) : "–"}</td>
                              <td className="py-3 pr-3 text-right lining-nums">{fmt(c.ctr, "pct")}</td>
                              <td className="py-3 text-right font-semibold text-ink lining-nums">{c.value ? fmt(c.roas, "ratio") : "–"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                </div>
              </>
            )}
          </section>

          {/* 04 Website */}
          <section aria-labelledby="website" className="space-y-5">
            <SectionHead id="website" n="04" title="From social to" em="your website" note="Visits and sign-ups that started on a social post." />
            {!d.web ? (
              <Nudge text="Plug in Google Analytics 4 to see visits from each network and the sign-ups, RSVPs and purchases they lead to." href="/plugins" cta="Plug in Google Analytics" />
            ) : (
              <section className={`${card} overflow-hidden`} aria-label="Website results">
                <Strip
                  items={[
                    { label: "Visits from social", value: fmt(d.web.now.sessions), change: ch(d.web.now.sessions, d.web.prev?.sessions) },
                    { label: "Engaged visits", value: fmt(d.web.now.engagedRate, "pct"), change: d.web.prev ? ch(d.web.now.engagedRate, d.web.prev.engagedRate, "pct") : undefined },
                    { label: "Sign-ups and key events", value: fmt(d.web.now.keyEvents), change: ch(d.web.now.keyEvents, d.web.prev?.keyEvents) },
                    { label: "Conversion rate", value: fmt(d.web.now.convRate, "pct"), change: d.web.prev ? ch(d.web.now.convRate, d.web.prev.convRate, "pct") : undefined },
                  ]}
                />
                <div className="p-5 sm:p-7" style={{ borderTop: `1px solid ${hair}` }}>
                  <h3 className="label mb-4 text-deepred">Visits by network</h3>
                  <ul className="space-y-3">
                    {d.web.bySource.map((s, i) => {
                      const max = d.web!.bySource[0]?.sessions || 1;
                      return (
                        <li key={s.source} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3 text-[13.5px] sm:grid-cols-[8rem_1fr_4rem_6rem]">
                          <span className="truncate text-ink"><PlatformMark platform={s.source} /></span>
                          <span className="h-2 rounded-full" style={{ background: "rgb(59 42 48 / 0.05)" }}>
                            <span className="block h-2 rounded-full" style={{ width: `${(s.sessions / max) * 100}%`, background: SERIES[i % SERIES.length], boxShadow: SERIES_EDGE }} />
                          </span>
                          <span className="text-right font-semibold text-ink lining-nums">{fmt(s.sessions)}</span>
                          <span className="hidden text-right text-charcoal lining-nums sm:block">{fmt(s.keyEvents)} sign-ups</span>
                        </li>
                      );
                    })}
                  </ul>
                  <TableView head={["Network", "Visits", "Engaged", "Key events", "Conversion"]} rows={d.web.bySource.map((s) => [s.source, s.sessions, s.engaged, s.keyEvents, fmt(s.convRate, "pct")])} />
                </div>
              </section>
            )}
          </section>
        </>
      )}

      {/* 05 Reports */}
      <section aria-labelledby="reports" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHead id="reports" n={d.mode === "empty" ? "" : "05"} title="Saved" em="reports" />
          <form action={generateReportAction} className="flex gap-2">
            <select name="kind" className="select" aria-label="Report type">
              <option value="daily">Daily summary</option>
              <option value="weekly">Weekly report</option>
              <option value="monthly">Monthly report</option>
              <option value="quarterly">Quarterly review</option>
            </select>
            <button className="btn btn-sm">Generate now</button>
          </form>
        </div>
        {reps.length === 0 ? (
          <Empty title="No reports yet." />
        ) : (
          <ul className={`${card} px-6`}>
            {reps.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-3.5" style={{ borderBottom: `1px solid ${hair}` }}>
                <Link href={r.kind === "competitor" ? `/competitors?report=${r.id}` : `/analytics/reports/${r.id}`}>{r.title}</Link>
                <span className="text-sm">
                  {r.periodStart} to {r.periodEnd} · {formatBrisbane(r.createdAt)} · <a href={`/api/reports/${r.id}/export?format=csv`}>CSV</a> · <a href={`/api/reports/${r.id}/export?format=json`}>JSON</a>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
