import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { reports } from "@/db/schema";
import { Empty, PLATFORM_LABEL } from "@/components/ui";
import { Columns, Donut, Heatmap, LiveRefresh, TableView, TrendLine } from "@/components/charts";
import { fmt, SERIES, type Fmt } from "@/lib/chart-format";
import { dashboard, type Kpi } from "@/lib/analytics-dashboard";
import { requireUser } from "@/lib/auth";
import { formatBrisbane } from "@/lib/scheduling";
import { Icon } from "../overview-ui";
import { generateReportAction } from "../actions";
import { loadTestDataAction, syncNowAction } from "../plugins/actions";

export const dynamic = "force-dynamic";

const panel = "rounded-[24px] bg-white ring-1 ring-inset ring-[rgb(158_9_98/0.1)]";
const PERIODS = [7, 30, 90];
const KPI_ICON: Record<string, string> = { followers: "chat", engagement: "spark", reach: "eye", impressions: "chart", rate: "check", net: "plus", visits: "home", clicks: "send" };

function Delta({ now, prev, format, days }: { now: number; prev: number | null; format: Fmt; days: number }) {
  if (prev === null || prev === 0) return <span className="text-[12px] text-charcoal">No earlier data to compare</span>;
  const change = format === "pct" ? now - prev : (now - prev) / Math.abs(prev);
  const up = change >= 0;
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-[12px]">
      <span className={`rounded-full px-2 py-0.5 font-bold ${up ? "bg-ink text-white" : "bg-signal text-white"}`}>
        {up ? "▲" : "▼"} {format === "pct" ? `${Math.abs(change * 100).toFixed(1)} pts` : `${Math.abs(change * 100).toFixed(1)}%`}
      </span>
      <span className="text-charcoal">vs previous {days} days</span>
    </span>
  );
}

function KpiCard({ k, days, big }: { k: Kpi; days: number; big?: boolean }) {
  return (
    <div className={`${panel} flex flex-col gap-2 p-5`} title={k.hint}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13.5px] font-semibold text-ink">{k.label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-hot/8 text-deepred">
          <Icon name={KPI_ICON[k.key] ?? "spark"} className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className={`font-sans font-bold leading-none text-ink lining-nums tabular-nums ${big ? "text-[2.2rem]" : "text-[1.7rem]"}`}>{fmt(k.value, k.format)}</p>
      <Delta now={k.value} prev={k.prev} format={k.format} days={days} />
    </div>
  );
}

function Panel({ title, hint, children, className = "", action }: { title: string; hint?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`${panel} min-w-0 p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[1.05rem] font-bold leading-tight text-ink" style={{ fontFamily: "var(--font-sans)" }}>
            {title}
          </h3>
          {hint && <p className="mt-0.5 text-[12.5px] text-charcoal">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Bars({ data, label }: { data: Record<string, number>; label: string }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(...rows.map((r) => r[1]), 1);
  return (
    <div>
      <ul className="space-y-2" aria-label={label}>
        {rows.map(([k, v]) => (
          <li key={k} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-2 text-[13px]">
            <span className="truncate text-ink">{k}</span>
            <span className="h-2.5 rounded-r-[4px] bg-hot/10">
              <span className="block h-2.5 rounded-r-[4px]" style={{ width: `${(v / max) * 100}%`, background: SERIES[5] }} />
            </span>
            <span className="text-right font-semibold text-ink lining-nums">{v.toFixed(0)}%</span>
          </li>
        ))}
      </ul>
      <TableView head={[label, "Share"]} rows={rows.map(([k, v]) => [k, `${v.toFixed(1)}%`])} />
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <div className="rounded-[18px] bg-hot/3 px-4 py-3 ring-1 ring-inset ring-[rgb(158_9_98/0.06)]">
      <p className="text-[12.5px] font-semibold text-charcoal">{label}</p>
      <p className="mt-1 text-[1.45rem] font-bold leading-none text-ink lining-nums tabular-nums">{value}</p>
      {sub && <div className="mt-1.5">{sub}</div>}
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string; test?: string }> }) {
  const me = await requireUser("viewer");
  const sp = await searchParams;
  const days = PERIODS.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const db = await getDb();
  const [d, reps] = await Promise.all([dashboard(db, { days, forceTest: sp.test === "1" }), db.select().from(reports).orderBy(desc(reports.createdAt)).limit(12)]);
  const pc = (a: number, b: number) => { if (!b) return null; const c = ((a - b) / Math.abs(b)) * 100; return `${c >= 0 ? "▲" : "▼"} ${Math.abs(c).toFixed(1)}%`; };
  const cur = d.paid?.currency ?? "AUD";
  const totalSent = d.sentiment.positive + d.sentiment.neutral + d.sentiment.negative;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-deepred">Analytics</p>
          <h1 className="mt-2 text-[2.4rem] font-medium leading-tight text-ink sm:text-[3rem]">
            Social media <em className="text-deepred">analytics</em>.
          </h1>
          <p className="mt-1 text-[15px]">Performance, engagement, growth and paid results across every platform, in one place.</p>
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

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Period" className="segmented segmented-sm">
          {PERIODS.map((p) => (
            <Link key={p} href={`/analytics?days=${p}${sp.test === "1" ? "&test=1" : ""}`} aria-current={days === p ? "page" : undefined} className="seg">
              {p} days
            </Link>
          ))}
        </nav>
        {d.mode === "test" && <span className="rounded-full bg-ink px-3 py-1 text-[12.5px] font-bold text-white">Showing test data, not real results</span>}
      </div>

      {d.mode === "empty" ? (
        <div className={`${panel} p-8 text-center`}>
          <p className="font-serif text-[2rem] font-medium text-ink">
            No numbers <em className="text-deepred">yet</em>.
          </p>
          <p className="mx-auto mt-2 max-w-xl text-[15px]">Plug in your social accounts, ads accounts and Google Analytics and results start flowing in on the next sync. Nothing here is ever estimated or made up.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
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
          {/* Headline numbers */}
          <section aria-label="Headline numbers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {d.kpis.slice(0, 4).map((k) => (
              <KpiCard key={k.key} k={k} days={days} big />
            ))}
            {d.kpis.slice(4).map((k) => (
              <KpiCard key={k.key} k={k} days={days} />
            ))}
          </section>

          {/* Growth, engagement and sentiment */}
          <div className="grid gap-5 xl:grid-cols-3">
            <Panel title="Audience growth trend" hint="Net new followers per month, last 6 months">
              <Columns data={d.months.map((m) => ({ label: m.label, value: m.value }))} label="Net new followers" />
            </Panel>
            <Panel title="Audience insights" hint={`Engagement rate by day posted, last ${days} days`}>
              <Columns data={d.byWeekday.map((w) => ({ label: w.label, value: w.value, note: `${w.n} ${w.n === 1 ? "post" : "posts"}` }))} format="pct" label="Engagement rate" highlightLast={false} />
            </Panel>
            <Panel title="Audience sentiment" hint={`Comments and messages, last ${days} days`}>
              {totalSent === 0 ? (
                <p className="text-[14px]">No comments or messages in this period yet. Sentiment comes from the community inbox.</p>
              ) : (
                <Donut
                  label="Audience sentiment"
                  centre={String(totalSent)}
                  parts={[
                    { label: "Positive", value: d.sentiment.positive, color: SERIES[1] },
                    { label: "Neutral", value: d.sentiment.neutral, color: "#CFC6C9" },
                    { label: "Negative", value: d.sentiment.negative, color: SERIES[0] },
                  ]}
                />
              )}
            </Panel>
          </div>

          {/* Reach over time */}
          <Panel title="Reach over time" hint={`Accounts reached each day, compared with the ${days} days before`}>
            <TrendLine data={d.daily} label="Daily reach" nowLabel={`Last ${days} days`} prevLabel={`The ${days} days before`} />
          </Panel>

          {/* When to post */}
          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Optimal posting time" hint="Average engagement rate by day and time posted (Brisbane), last 4 months">
              <Heatmap rows={d.heat} label="Engagement rate by day and time posted" />
            </Panel>
            <Panel title="When your followers are online" hint="Share of followers active each hour (Brisbane), from Instagram">
              {d.audience?.activeHours ? (
                <Columns data={d.audience.activeHours.map((v, h) => ({ label: h % 3 === 0 ? `${h === 0 ? 12 : h > 12 ? h - 12 : h}${h < 12 ? "am" : "pm"}` : "", value: v }))} label="Followers online" highlightLast={false} height={180} />
              ) : (
                <p className="text-[14px]">Appears once Instagram is connected and the account has 100 or more followers.</p>
              )}
            </Panel>
          </div>

          {/* Platform overview */}
          <Panel title="Platform performance overview" hint={`Last ${days} days`}>
            {d.platformRows.length === 0 ? (
              <p className="text-[14px]">No platform results yet.</p>
            ) : (
              <div className="-mx-2 overflow-x-auto px-2">
                <table className="w-full min-w-[720px] text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[rgb(42_26_29/0.1)] text-[12.5px] text-charcoal">
                      {["Platform", "Followers", "Net new", "Reach", "Engagements", "Eng. rate", "Posts", "Ad spend"].map((h, i) => (
                        <th key={h} className={`py-2 pr-3 font-semibold ${i ? "text-right" : ""}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgb(42_26_29/0.06)]">
                    {d.platformRows.map((p, i) => (
                      <tr key={p.platform}>
                        <td className="py-2.5 pr-3">
                          <span className="flex items-center gap-2 font-semibold text-ink">
                            <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />
                            {PLATFORM_LABEL[p.platform] ?? p.platform}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-right lining-nums">{fmt(p.followers)}</td>
                        <td className={`py-2.5 pr-3 text-right lining-nums ${p.net < 0 ? "text-deepred" : ""}`}>{`${p.net >= 0 ? "+" : ""}${fmt(p.net)}`}</td>
                        <td className="py-2.5 pr-3 text-right lining-nums">{fmt(p.reach)}</td>
                        <td className="py-2.5 pr-3 text-right lining-nums">{fmt(p.engagements)}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-ink lining-nums">{p.posts ? fmt(p.rate, "pct") : "–"}</td>
                        <td className="py-2.5 pr-3 text-right lining-nums">{p.posts}</td>
                        <td className="py-2.5 text-right lining-nums">{p.spend ? fmt(p.spend, "money", cur) : "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* Who the audience is */}
          {d.audience && (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              <Panel title="Age">
                <Bars data={d.audience.age} label="Age" />
              </Panel>
              <Panel title="Gender">
                <Bars data={d.audience.gender} label="Gender" />
              </Panel>
              <Panel title="Top cities">
                <Bars data={d.audience.cities} label="City" />
              </Panel>
              <Panel title="Top countries">
                <Bars data={d.audience.countries} label="Country" />
              </Panel>
            </div>
          )}

          {/* Paid advertising */}
          <section aria-labelledby="paid" className="space-y-5">
            <h2 id="paid" className="text-[1.9rem] font-medium text-ink">
              Paid <em className="text-deepred">advertising</em>.
            </h2>
            {!d.paid ? (
              <div className={`${panel} flex flex-wrap items-center justify-between gap-4 p-5`}>
                <p className="max-w-2xl text-[14.5px]">No ad results yet. Plug in your Meta ad account (Facebook and Instagram ads) and the others you use, and spend, cost per result and return on ad spend appear here every hour.</p>
                <Link href="/plugins" className="btn btn-sm">
                  Plug in an ads account
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {(
                    [
                      ["Spend", fmt(d.paid.now.spend, "money", cur), d.paid.prev && pc(d.paid.now.spend, d.paid.prev.spend)],
                      ["Return on ad spend", d.paid.now.value ? fmt(d.paid.now.roas, "ratio") : "–", d.paid.prev?.value ? pc(d.paid.now.roas, d.paid.prev.roas) : null],
                      ["Results (conversions)", fmt(d.paid.now.conversions), d.paid.prev && pc(d.paid.now.conversions, d.paid.prev.conversions)],
                      ["Cost per result", d.paid.now.conversions ? fmt(d.paid.now.cpa, "money", cur) : "–", d.paid.prev?.conversions ? pc(d.paid.now.cpa, d.paid.prev.cpa) : null],
                      ["Click-through rate", fmt(d.paid.now.ctr, "pct"), d.paid.prev && pc(d.paid.now.ctr, d.paid.prev.ctr)],
                      ["Cost per click", d.paid.now.clicks ? fmt(d.paid.now.cpc, "money", cur) : "–", d.paid.prev?.clicks ? pc(d.paid.now.cpc, d.paid.prev.cpc) : null],
                      ["Cost per 1,000 views (CPM)", fmt(d.paid.now.cpm, "money", cur), d.paid.prev && pc(d.paid.now.cpm, d.paid.prev.cpm)],
                      ["Leads", fmt(d.paid.now.leads), d.paid.now.leads ? <span className="text-[12px] text-charcoal">{fmt(d.paid.now.cpl, "money", cur)} per lead</span> : null],
                    ] as [string, string, React.ReactNode][]
                  ).map(([label, value, sub]) => (
                    <Tile key={label} label={label} value={value} sub={typeof sub === "string" ? <span className="text-[12px] text-charcoal">{sub} vs previous {days} days</span> : sub} />
                  ))}
                </div>
                <div className="grid gap-5 2xl:grid-cols-5">
                  <Panel title="Daily spend" hint={`Last ${Math.min(14, days)} days`} className="2xl:col-span-2">
                    <Columns data={d.paid.spendDaily.slice(-14)} format="money" label="Spend" highlightLast={false} />
                  </Panel>
                  <Panel title="Campaigns" hint={`Frequency ${d.paid.now.frequency.toFixed(1)} · reach ${fmt(d.paid.now.reach)}`} className="2xl:col-span-3">
                    <div className="-mx-2 overflow-x-auto px-2">
                      <table className="w-full min-w-[640px] text-left text-[13.5px]">
                        <thead>
                          <tr className="border-b border-[rgb(42_26_29/0.1)] text-[12px] text-charcoal">
                            {["Campaign", "Spend", "Results", "Cost/result", "CTR", "ROAS"].map((h, i) => (
                              <th key={h} className={`py-2 pr-3 font-semibold ${i ? "text-right" : ""}`}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgb(42_26_29/0.06)]">
                          {d.paid.campaigns.map((c) => (
                            <tr key={c.id}>
                              <td className="py-2.5 pr-3">
                                <span className="block font-semibold text-ink">{c.name}</span>
                                <span className="text-[11.5px] text-charcoal">{c.platform === "meta" ? "Meta" : c.platform} · {(c.objective ?? "").replace(/^OUTCOME_/, "").toLowerCase()}</span>
                              </td>
                              <td className="py-2.5 pr-3 text-right lining-nums">{fmt(c.spend, "money", cur)}</td>
                              <td className="py-2.5 pr-3 text-right lining-nums">{fmt(c.conversions)}</td>
                              <td className="py-2.5 pr-3 text-right lining-nums">{c.conversions ? fmt(c.cpa, "money", cur) : "–"}</td>
                              <td className="py-2.5 pr-3 text-right lining-nums">{fmt(c.ctr, "pct")}</td>
                              <td className="py-2.5 text-right font-semibold text-ink lining-nums">{c.value ? fmt(c.roas, "ratio") : "–"}</td>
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

          {/* Website results from social */}
          <section aria-labelledby="web" className="space-y-5">
            <h2 id="web" className="text-[1.9rem] font-medium text-ink">
              From social to <em className="text-deepred">your website</em>.
            </h2>
            {!d.web ? (
              <div className={`${panel} flex flex-wrap items-center justify-between gap-4 p-5`}>
                <p className="max-w-2xl text-[14.5px]">Plug in Google Analytics 4 to see visits from each network and the sign-ups, RSVPs and purchases they lead to.</p>
                <Link href="/plugins" className="btn btn-sm">
                  Plug in Google Analytics
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 xl:grid-cols-5">
                <div className="grid grid-cols-2 gap-3 xl:col-span-2">
                  <Tile label="Visits from social" value={fmt(d.web.now.sessions)} sub={d.web.prev ? <span className="text-[12px] text-charcoal">{pc(d.web.now.sessions, d.web.prev.sessions)} vs previous {days} days</span> : null} />
                  <Tile label="Engaged visits" value={fmt(d.web.now.engagedRate, "pct")} />
                  <Tile label="Sign-ups and key events" value={fmt(d.web.now.keyEvents)} />
                  <Tile label="Conversion rate" value={fmt(d.web.now.convRate, "pct")} />
                </div>
                <Panel title="Visits by network" className="xl:col-span-3">
                  <ul className="space-y-2.5">
                    {d.web.bySource.map((s, i) => {
                      const max = d.web!.bySource[0]?.sessions || 1;
                      return (
                        <li key={s.source} className="grid grid-cols-[7rem_1fr_4rem_5rem] items-center gap-3 text-[13.5px]">
                          <span className="truncate text-ink">{PLATFORM_LABEL[s.source] ?? s.source}</span>
                          <span className="h-2.5 rounded-r-[4px] bg-hot/5">
                            <span className="block h-2.5 rounded-r-[4px]" style={{ width: `${(s.sessions / max) * 100}%`, background: SERIES[i % SERIES.length] }} />
                          </span>
                          <span className="text-right font-semibold text-ink lining-nums">{fmt(s.sessions)}</span>
                          <span className="text-right text-charcoal lining-nums">{fmt(s.keyEvents)} events</span>
                        </li>
                      );
                    })}
                  </ul>
                  <TableView head={["Network", "Visits", "Engaged", "Key events", "Conversion"]} rows={d.web.bySource.map((s) => [s.source, s.sessions, s.engaged, s.keyEvents, fmt(s.convRate, "pct")])} />
                </Panel>
              </div>
            )}
          </section>

          {/* Top posts */}
          <Panel title="Top posts" hint={`By engagement rate, last ${days} days (${d.postCount} posts with results)`}>
            {d.topPosts.length === 0 ? (
              <p className="text-[14px]">No published posts with results in this period.</p>
            ) : (
              <ol className="divide-y divide-[rgb(42_26_29/0.06)]">
                {d.topPosts.map((p, i) => (
                  <li key={p.postId} className="flex items-center gap-4 py-3">
                    <span className="w-6 text-[1.2rem] font-bold text-deepred lining-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">{p.liveUrl ? <a href={p.liveUrl} target="_blank" rel="noreferrer" className="text-ink">{p.hook}</a> : p.hook}</span>
                      <span className="text-[12px] text-charcoal">
                        {PLATFORM_LABEL[p.platform] ?? p.platform} · {p.publishedAt ? formatBrisbane(p.publishedAt) : ""}
                      </span>
                    </span>
                    <span className="text-right text-[13px]">
                      <span className="block font-bold text-ink lining-nums">{fmt(p.engagementRate, "pct")}</span>
                      <span className="text-charcoal lining-nums">
                        {fmt(p.reach)} reach · {fmt(p.shares)} shares · {fmt(p.saves)} saves
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[1.9rem] font-medium text-ink">
            Reports<em className="text-deepred">.</em>
          </h2>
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
          <ul className={`${panel} divide-y divide-rosemist px-5`}>
            {reps.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-3">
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
