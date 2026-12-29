import { CountUp } from "@/components/motion";
import { Trend } from "@/components/trend";
import Link from "next/link";
import { and, desc, gte, inArray, notInArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { accountMetrics, accounts, designs, posts } from "@/db/schema";
import { PlatformIcon } from "@/components/platform-icon";
import { PlatformMark } from "@/components/ui";
import { algorithmSignals, dataDecisions, postPerformance, type PostPerf, type Signal } from "@/lib/analytics";
import { formatBrisbane } from "@/lib/scheduling";

/**
 * Overview analytics: headline metrics, a per-platform table, the engagement mix and top posts.
 * Real (API-sourced) numbers only. If there is no real data yet but sandbox test data exists,
 * it is shown and clearly labelled as test data; nothing is ever made up.
 */

const DAYS = 30;

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m` : n >= 10_000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const engagements = (p: PostPerf) => p.likes + p.comments + p.shares + p.saves;

type Totals = { posts: number; reach: number; impressions: number; engagements: number; views: number; clicks: number; profileVisits: number; likes: number; comments: number; shares: number; saves: number; watch: number };
function totals(perf: PostPerf[]): Totals {
  const t: Totals = { posts: perf.length, reach: 0, impressions: 0, engagements: 0, views: 0, clicks: 0, profileVisits: 0, likes: 0, comments: 0, shares: 0, saves: 0, watch: 0 };
  for (const p of perf) {
    t.reach += p.reach;
    t.impressions += p.impressions;
    t.engagements += engagements(p);
    t.views += p.views;
    t.clicks += p.clicks;
    t.profileVisits += p.profileVisits;
    t.likes += p.likes;
    t.comments += p.comments;
    t.shares += p.shares;
    t.saves += p.saves;
    t.watch += p.watchTimeSeconds;
  }
  return t;
}
const rate = (t: Totals) => (t.engagements ? t.engagements / Math.max(1, t.reach || t.impressions) : 0);

function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return <span className="text-[12px]">no earlier data</span>;
  const d = Math.round(((now - before) / before) * 100);
  return (
    <span className="flex flex-col items-start gap-1.5 text-[12px] text-ink">
      <Trend up={d >= 0} flat={d === 0}>{Math.abs(d)}%</Trend>
      <span>vs previous {DAYS} days</span>
    </span>
  );
}

/** Label, number and change share their rows with the tiles beside them, so each starts at the same height. */
/** Every number sits on a 3% Vermilion tint with a solid Vermilion outline and dark writing, so red isn't doing all the work (owner request, 28 Dec 2026). */
function Metric({ label, value, now, before, hint }: { label: string; value: string; now?: number; before?: number; hint: string }) {
  return (
    <div className="row-span-3 grid grid-rows-subgrid gap-y-1 rounded-[22px] bg-tangerine/3 p-4 ring-1 ring-inset ring-tangerine sm:p-5" title={hint}>
      <p className="text-[14px] font-semibold text-ink">{label}</p>
      <p className="kpi text-3xl font-semibold! text-ink! sm:text-4xl">
        <CountUp value={value} />
      </p>
      {now !== undefined && before !== undefined ? <Delta now={now} before={before} /> : <span className="text-[12px]">{hint}</span>}
    </div>
  );
}

/** Section headings in the same serif as the page titles, a size down. */
function SubHead({ lead, end }: { lead: string; end: string }) {
  return (
    <h3 className="mb-4 border-b border-[rgb(188_0_7/0.2)] pb-3 font-serif text-[1.65rem] font-medium leading-tight text-ink">
      {lead} <em className="text-deepred">{end}</em>
    </h3>
  );
}

const showSignal = (s: Signal) => (s.value == null ? "–" : s.unit === "pct" ? `${(s.value * 100).toFixed(s.value < 0.01 ? 2 : 1)}%` : `${s.value.toFixed(1)}s`);
/** Whole-number change on the last period, or null when there's nothing to compare. */
const change = (s: Signal) => (s.value != null && s.prev ? Math.round(((s.value - s.prev) / s.prev) * 100) : null);

function SignalTrend({ s }: { s: Signal }) {
  const c = change(s);
  if (c === null) return null;
  return c === 0 ? <span className="inline-block rounded-[8px] px-2 py-0.5 text-[12px] font-semibold text-ink ring-1 ring-inset ring-charcoal/30">Same</span> : <Trend up={c > 0}>{Math.abs(c)}%</Trend>;
}

/** The one number that needs her first, large, with the rest as a quiet list ("Focus first", owner's choice, 28 Dec 2026). */
function FocusFirst({ signals }: { signals: Signal[] }) {
  const read = signals.filter((s) => s.value != null);
  const waiting = signals.filter((s) => s.value == null);
  const moved = read.filter((s) => change(s)).sort((a, b) => change(a)! - change(b)!);
  // The biggest fall. If nothing fell, the biggest rise, so there's still one clear thing to do.
  const focus = moved.length ? (change(moved[0])! < 0 ? moved[0] : moved[moved.length - 1]) : undefined;
  const falling = focus && change(focus)! < 0;
  return (
    <div className="@container">
      <div className={`grid gap-x-5 gap-y-4 ${focus ? "@md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : ""}`}>
        {focus && (
          <div className="self-start rounded-[22px] bg-shell p-5 sm:p-6">
            <p className="label text-deepred">{falling ? "Work on this first" : "Keep doing this"}</p>
            <p className="mt-3 text-[15.5px] font-semibold text-ink">{focus.label}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="kpi text-[2.9rem] leading-none text-ink!">{showSignal(focus)}</span>
              <SignalTrend s={focus} />
            </p>
            <p className="mt-3 text-[15px] leading-snug text-ink">{focus.act}</p>
          </div>
        )}
        <ul className="divide-y divide-charcoal/15 self-center">
          {read
            .filter((s) => s !== focus)
            .map((s) => (
              <li key={s.key} className="grid grid-cols-[minmax(0,1fr)_3rem_3.75rem] items-center gap-2 py-2.5 text-[14.5px]" title={s.act}>
                <span className="font-semibold text-ink">{s.label}</span>
                <span className="lining-nums">{showSignal(s)}</span>
                <span className="justify-self-end">
                  <SignalTrend s={s} />
                </span>
              </li>
            ))}
          {waiting.length > 0 && <li className="py-2.5 text-[13.5px]">Still waiting for numbers: {waiting.map((s) => s.label.toLowerCase()).join(", ")}.</li>}
        </ul>
      </div>
    </div>
  );
}

export async function OverviewAnalytics({ db }: { db: Db }) {
  const to = new Date();
  const from = new Date(to.getTime() - DAYS * 86400_000);
  const prevFrom = new Date(from.getTime() - DAYS * 86400_000);
  const fromDay = prevFrom.toISOString().slice(0, 10);

  let [perf, prev] = await Promise.all([postPerformance(db, from, to, false), postPerformance(db, prevFrom, from, false)]);
  let sample = false;
  if (perf.length === 0) {
    const [sp, spPrev] = await Promise.all([postPerformance(db, from, to, true), postPerformance(db, prevFrom, from, true)]);
    if (sp.length) {
      perf = sp;
      prev = spPrev;
      sample = true;
    }
  }

  const [accs, metrics] = await Promise.all([
    db.select().from(accounts),
    db.select().from(accountMetrics).where(gte(accountMetrics.date, fromDay)).orderBy(desc(accountMetrics.date)),
  ]);
  const accById = new Map(accs.map((a) => [a.id, a]));

  // Followers per platform: latest count per account, plus net change within the period.
  const fromStr = from.toISOString().slice(0, 10);
  const seen = new Set<string>();
  const byPlatform = new Map<string, { followers: number; net: number; prevNet: number; handles: string[]; connected: boolean }>();
  const row = (platform: string) => {
    const r = byPlatform.get(platform) ?? { followers: 0, net: 0, prevNet: 0, handles: [], connected: false };
    byPlatform.set(platform, r);
    return r;
  };
  for (const a of accs) {
    if (a.platform === "sandbox" && !sample) continue;
    const r = row(a.platform);
    r.handles.push(a.handle);
    if (a.status === "connected") r.connected = true;
  }
  for (const m of metrics) {
    if (m.isSandbox && !sample) continue;
    const a = accById.get(m.accountId);
    if (!a) continue;
    const r = row(a.platform);
    if (!seen.has(m.accountId)) {
      seen.add(m.accountId);
      r.followers += m.followers;
    }
    if (m.date >= fromStr) r.net += m.newFollowers - m.unfollows;
    else r.prevNet += m.newFollowers - m.unfollows;
  }
  const perfByPlatform = new Map<string, PostPerf[]>();
  for (const p of perf) perfByPlatform.set(p.platform, [...(perfByPlatform.get(p.platform) ?? []), p]);
  for (const k of perfByPlatform.keys()) row(k);

  const now = totals(perf);
  const before = totals(prev);
  const followers = [...byPlatform.values()].reduce((a, r) => a + r.followers, 0);
  const net = [...byPlatform.values()].reduce((a, r) => a + r.net, 0);
  const prevNet = [...byPlatform.values()].reduce((a, r) => a + r.prevNet, 0);

  const platforms = [...byPlatform.entries()]
    .map(([platform, r]) => {
      const list = perfByPlatform.get(platform) ?? [];
      const t = totals(list);
      const best = [...list].sort((a, b) => b.engagementRate - a.engagementRate)[0];
      return { platform, ...r, t, er: rate(t), best };
    })
    .sort((a, b) => b.t.reach - a.t.reach || b.followers - a.followers);

  const top = [...perf].filter((p) => p.reach || p.impressions).sort((a, b) => b.engagementRate - a.engagementRate).slice(0, 5);
  // Each post's picture: the approved design, or its newest one.
  const topIds = top.map((p) => p.postId);
  const [approvedArt, art] = topIds.length
    ? await Promise.all([
        db.select({ id: posts.id, design: posts.approvedDesignId }).from(posts).where(inArray(posts.id, topIds)),
        db.select({ id: designs.id, postId: designs.postId }).from(designs).where(and(inArray(designs.postId, topIds), notInArray(designs.status, ["superseded", "denied"]))).orderBy(desc(designs.createdAt)),
      ])
    : [[], []];
  const picture = (id: string) => approvedArt.find((a) => a.id === id)?.design ?? art.find((d) => d.postId === id)?.id;
  const mix = [
    { k: "Likes", v: now.likes, c: "bg-signal", ring: "ring-signal/20" },
    { k: "Comments", v: now.comments, c: "bg-hot", ring: "ring-hot/20" },
    { k: "Shares", v: now.shares, c: "bg-gold", ring: "ring-gold/20" },
    { k: "Saves", v: now.saves, c: "bg-rose", ring: "ring-rose/20" },
  ];
  const hasData = perf.length > 0 || followers > 0;
  const signals = algorithmSignals(perf, prev);
  const decisions = dataDecisions(perf);

  return (
    <section aria-labelledby="perf" className="space-y-5">
      <div className="pb-4 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-5 border-b border-charcoal/20 pb-5">
          <div>
            <p className="label text-deepred lining-nums">Last {DAYS} days</p>
            <h2 id="perf" className="mt-2 text-[1.9rem] text-ink sm:text-[2.2rem]">
              How the channels are <em className="text-tangerine!">doing</em>
            </h2>
          </div>
          <Link href="/analytics" className="btn border-tangerine! bg-tangerine! text-white! hover:bg-white! hover:text-deepred!">
            Open full analytics
          </Link>
        </div>
        {sample && <p className="mt-3 text-[13px]">Test data, not real results</p>}
      </div>

      {!hasData ? (
        <div className="card-tint text-[15px]">
          No numbers yet. Real results appear here once your accounts are connected and posts go live:{" "}
          <Link href="/integrations">connect an account</Link>. Nothing is estimated or made up.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            <Metric label="Followers" value={fmt(followers)} hint="Across every connected account" />
            <Metric label="Net new followers" value={`${net >= 0 ? "+" : ""}${fmt(net)}`} now={net} before={prevNet} hint="New followers minus unfollows" />
            <Metric label="Reach" value={fmt(now.reach)} now={now.reach} before={before.reach} hint="People who saw a post at least once" />
            <Metric label="Impressions" value={fmt(now.impressions)} now={now.impressions} before={before.impressions} hint="Total times posts were shown" />
            <Metric label="Engagements" value={fmt(now.engagements)} now={now.engagements} before={before.engagements} hint="Likes, comments, shares and saves" />
            <Metric label="Engagement rate" value={pct(rate(now))} now={rate(now)} before={rate(before)} hint="Engagements ÷ reach" />
            <Metric label="Video views" value={fmt(now.views)} now={now.views} before={before.views} hint={`Watch time ${Math.round(now.watch / 3600)} hours`} />
            <Metric label="Link clicks" value={fmt(now.clicks)} now={now.clicks} before={before.clicks} hint={`Profile visits ${fmt(now.profileVisits)}`} />
          </div>

          <div className="grid gap-5 xl:grid-cols-5">
            <div className="card-tint xl:col-span-2">
              <SubHead lead="What to do" end="next" />
              <p className="mb-4 text-[13.5px]">What the numbers suggest, ranked on shares, saves and comments per person reached: the signals platforms reward most.</p>
              <ol className="space-y-3 text-[15px] leading-snug">
                {decisions.map((d, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="font-serif text-xl font-light leading-none text-signal" aria-hidden>
                      ✦
                    </span>
                    <span>{d}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="card xl:col-span-3">
              <SubHead lead="What gets you" end="seen" />
              <p className="mb-5 text-[13.5px]">For every person reached, compared with the {DAYS} days before.</p>
              <FocusFirst signals={signals} />
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <div className="card min-w-0 xl:col-span-2">
              <SubHead lead="Platform by" end="platform" />
              <div className="-mx-2 overflow-x-auto px-2">
                <table className="w-full min-w-[640px] text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-rosemist text-[13px] text-ink">
                      <th className="py-2 pr-3 font-normal">Platform</th>
                      <th className="py-2 pr-3 text-right font-normal">Followers</th>
                      <th className="py-2 pr-3 text-right font-normal">Net new</th>
                      <th className="py-2 pr-3 text-right font-normal">Posts</th>
                      <th className="py-2 pr-3 text-right font-normal">Reach</th>
                      <th className="py-2 pr-3 text-right font-normal">Eng. rate</th>
                      <th className="py-2 pr-3 text-right font-normal">Shares</th>
                      <th className="py-2 pr-3 text-right font-normal">Saves</th>
                      <th className="py-2 text-right font-normal">Clicks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rosemist">
                    {platforms.map((p) => (
                      <tr key={p.platform}>
                        <td className="py-2.5 pr-3">
                          <span className="font-bold text-ink"><PlatformMark platform={p.platform} /></span>
                          <span className="block text-[12px]">{p.connected ? p.handles.join(", ") : "Not connected"}</span>
                        </td>
                        <td className="py-2.5 pr-3 text-right">{fmt(p.followers)}</td>
                        <td className={`py-2.5 pr-3 text-right ${p.net < 0 ? "text-deepred" : ""}`}>{`${p.net >= 0 ? "+" : ""}${fmt(p.net)}`}</td>
                        <td className="py-2.5 pr-3 text-right">{p.t.posts}</td>
                        <td className="py-2.5 pr-3 text-right">{fmt(p.t.reach)}</td>
                        <td className="py-2.5 pr-3 text-right font-bold text-ink">{p.t.posts ? pct(p.er) : "–"}</td>
                        <td className="py-2.5 pr-3 text-right">{fmt(p.t.shares)}</td>
                        <td className="py-2.5 pr-3 text-right">{fmt(p.t.saves)}</td>
                        <td className="py-2.5 text-right">{fmt(p.t.clicks)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <SubHead lead="How she" end="responds" />
              {now.engagements === 0 ? (
                <p className="text-[15px]">No engagement recorded yet.</p>
              ) : (
                <>
                  <div className="flex h-3 overflow-hidden rounded-full bg-rosemist" role="img" aria-label={mix.map((m) => `${m.k} ${m.v}`).join(", ")}>
                    {mix.map((m) => (m.v ? <span key={m.k} className={m.c} style={{ width: `${(m.v / now.engagements) * 100}%` }} /> : null))}
                  </div>
                  <ul className="mt-4 space-y-2 text-[14px]">
                    {mix.map((m) => (
                      <li key={m.k} className="flex items-center gap-2">
                        <span className={`mx-1 h-2.5 w-2.5 rounded-full ring-4 ${m.c} ${m.ring}`} aria-hidden />
                        <span>{m.k}</span>
                        <span className="ml-auto font-bold text-ink">{fmt(m.v)}</span>
                        <span className="w-12 text-right">{Math.round((m.v / now.engagements) * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[13px]">Shares and saves are the strongest signals that a post is worth more reach.</p>
                </>
              )}
            </div>
          </div>

          <div className="card">
            <SubHead lead="Your best" end="posts" />
            {top.length === 0 ? (
              <p className="text-[15px]">No published posts with results in the last {DAYS} days.</p>
            ) : (
              <ol className="divide-y divide-rosemist">
                {top.map((p, i) => (
                  <li key={p.postId} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-3 xl:grid-cols-[2rem_4rem_minmax(0,1fr)_auto]">
                    <span className="kpi hidden text-2xl xl:row-span-2 xl:block" aria-hidden>
                      {i + 1}
                    </span>
                    <p className="col-span-2 text-[13.5px] font-semibold leading-snug text-ink xl:col-span-3" title={p.hook}>
                      {p.liveUrl ? (
                        <a href={p.liveUrl} target="_blank" rel="noreferrer" className="text-ink">
                          {p.hook || "Untitled post"}
                        </a>
                      ) : (
                        p.hook || "Untitled post"
                      )}
                    </p>
                    <span className="row-span-2 flex h-20 w-16 items-center justify-center overflow-hidden rounded-[10px] bg-shell xl:row-span-1">
                      {picture(p.postId) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/designs/${picture(p.postId)}/image`} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <PlatformIcon platform={p.platform} className="h-6 w-6 text-deepred" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px]">
                        <span className="label mr-2 text-deepred"><PlatformMark platform={p.platform} /></span>
                        {p.format.replace(/_/g, " ")}
                        {p.publishedAt && ` · ${formatBrisbane(p.publishedAt)}`}
                      </p>
                    </div>
                    <dl className="col-start-2 grid grid-cols-3 gap-x-3 gap-y-1.5 text-left text-[12.5px] sm:grid-cols-6 xl:col-start-auto xl:min-w-[380px] xl:text-right">
                      {[
                        ["Rate", pct(p.engagementRate)],
                        ["Reach", fmt(p.reach)],
                        ["Likes", fmt(p.likes)],
                        ["Comm.", fmt(p.comments)],
                        ["Shares", fmt(p.shares)],
                        ["Saves", fmt(p.saves)],
                      ].map(([k, v]) => (
                        <div key={k} className="flex flex-col-reverse">
                          <dt>{k}</dt>
                          <dd className={`font-bold ${k === "Rate" ? "text-pinkdeep" : "text-ink"}`}>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}
    </section>
  );
}

