import { Chevron } from "@/components/chevron";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activityLog, posts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai/client";
import { AVA, getAvaConfig, latestBriefing, pillarBalance, STARTING_BRIEFING_LABEL } from "@/lib/ava";
import { BriefingEditor, InstructionsEditor, PillarsEditor, TypesEditor } from "./editors";
import { liveSignals, LIVE_DAYS } from "@/lib/trend-radar";
import { draftFromSignalAction, signalStatusAction } from "./radar-actions";
import { PlatformMark } from "@/components/ui";

const STAGE_LABEL: Record<string, string> = { emerging: "Emerging", rising: "Rising", peaking: "Peaking", fading: "Fading" };

/** "Edit" disclosure: the editor opens under the section without leaving the page. */
function EditPanel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group mt-6 rounded-[20px] bg-white ring-1 ring-inset ring-[rgb(188_0_7/0.2)] open:ring-[rgb(188_0_7/0.2)]">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-[14px] font-bold text-deepred [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blush text-[13px]">
          ✎
        </span>
        {label}
        <span aria-hidden className="ml-auto transition-transform group-open:rotate-180">
          <Chevron to="down" />
        </span>
      </summary>
      <div className="border-t border-rosemist px-5 py-5">{children}</div>
    </details>
  );
}
import { formatBrisbane } from "@/lib/scheduling";
import { runJobNow } from "../actions";
import { AvaAvatar } from "@/components/ava";
import { FindSteps } from "@/components/find-steps";
import { ConfettiBackdrop } from "@/components/ui";

export const dynamic = "force-dynamic";

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="mb-2 font-serif text-[1.5rem] font-medium italic leading-tight text-deepred">{title}</h3>
      <ul className="space-y-1.5 text-[14.5px] leading-snug">
        {items.map((i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden className="text-signal">
              ✦
            </span>
            <span>{i}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function AvaPage() {
  const user = await requireUser("viewer");
  const db = await getDb();
  const cfg = await getAvaConfig(db);
  const canEdit = user.role !== "viewer";
  const [{ briefing, date, isStarting }, bal, drafted, lastRun, signals, lastScan] = await Promise.all([
    latestBriefing(db),
    pillarBalance(db, cfg),
    db.select({ id: posts.id }).from(posts).where(eq(posts.author, "ava")),
    db.query.activityLog.findFirst({ where: and(eq(activityLog.job, "ava:trends")), orderBy: desc(activityLog.createdAt) }),
    liveSignals(db, { limit: 12 }),
    db.query.activityLog.findFirst({ where: eq(activityLog.job, "ava:radar"), orderBy: desc(activityLog.createdAt) }),
  ]);
  const ai = aiEnabled();
  const maxN = Math.max(1, ...bal.types.map((t) => t.n));

  return (
    <div className="space-y-14">
      {/* Profile */}
      <section className="px-6 pb-8 pt-48 sm:px-10 sm:pt-60 xl:pt-64">
        <ConfettiBackdrop fade="55%" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end">
          <AvaAvatar size="lg" />
          <div className="min-w-0 flex-1">
            <p className="label text-deepred">Your content team</p>
            <h1 className="mt-2 text-[2.6rem] font-medium leading-none text-ink sm:text-6xl">
              Meet <span className="script inline-block text-[1.2em] font-normal leading-none text-deepred">Ava</span>
            </h1>
            <p className="mt-2 text-[17px] font-bold text-ink">{AVA.role}</p>
            <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed">{AVA.summary}</p>
            <p className="mt-3 max-w-2xl text-[13px]">Ava is an AI persona: she drafts, you decide. Nothing she writes is published without your approval, and the brand brief always overrides her.</p>
          </div>
        </div>
        <div className="relative mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[14px]">
          <p>
            <span className="kpi text-3xl">{drafted.length}</span> <span className="font-bold text-ink">captions drafted</span>
          </p>
          <p>
            <span className="kpi text-3xl">{bal.total}</span> <span className="font-bold text-ink">posts tagged in 30 days</span>
          </p>
          <p className="self-center">
            <span className={"pill"}>{ai ? "Writing live" : "Waiting for the AI key"}</span>
          </p>
        </div>
      </section>

      {/* Three steps every post goes through */}
      <section aria-labelledby="found-title" id="found" className="scroll-mt-6">
        <p className="label text-deepred">Before every post</p>
        <h2 id="found-title" className="mt-2 text-[2.2rem] sm:text-[2.6rem]">
          Help her <em>find it</em>
        </h2>
        <p className="mb-7 mt-2 max-w-2xl text-[15px] leading-relaxed">Instagram has to know who to show your post to. Ava follows these three steps in everything she writes, and each post is checked against them before you approve it.</p>
        <FindSteps />
        <Link href="/profile#words" className="btn btn-primary mt-7">
          Words she&apos;d search <Chevron />
        </Link>
      </section>

      {/* Pillars */}
      <section aria-labelledby="pillars" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="label text-deepred">What the feed talks about</p>
          <h2 id="pillars" className="mt-2 text-[2.2rem] sm:text-[2.6rem]">
            Content <em>pillars</em>
          </h2>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed">Every post Ava writes is tagged with one pillar. She watches the last 30 days and favours whichever pillars are falling behind, so the feed stays balanced.</p>
          {bal.under.length > 0 && bal.total > 0 && (
            <p className="mt-3 text-[14px]">
              <strong className="text-ink">Ava&apos;s next focus:</strong> {bal.under.join(", ")}.
            </p>
          )}
        </div>
        <ul className="space-y-4">
          {bal.pillars.map((p) => (
            <li key={p.key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-serif text-[1.3rem] leading-tight text-deepred">{p.label}</span>
                <span className="text-[13px] font-bold text-ink">
                  {bal.total ? `${Math.round(p.share * 100)}%` : "–"} <span className="font-normal">of {Math.round(p.target * 100)}% target</span>
                </span>
              </div>
              <div className="relative mt-1.5 h-2.5 rounded-full bg-blush" aria-hidden>
                <div className="h-2.5 rounded-full bg-signal" style={{ width: `${Math.min(100, (p.share / Math.max(p.target * 2, 0.01)) * 100)}%` }} />
                <span className="absolute top-[-3px] h-4 w-0.5 rounded bg-ink" style={{ left: "50%" }} title="Target" />
              </div>
              <p className="mt-1 text-[13px]">{p.about}</p>
            </li>
          ))}
        </ul>
        {canEdit && (
          <div className="lg:col-span-2">
            <EditPanel label="Edit content pillars">
              <PillarsEditor initial={cfg.pillars} isOwner={user.role === "owner"} />
            </EditPanel>
          </div>
        )}
      </section>

      {/* Content types */}
      <section aria-labelledby="types">
        <p className="label text-deepred">How each post is built</p>
        <h2 id="types" className="mt-2 text-[2.2rem] sm:text-[2.6rem]">
          Content <em>types</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed">Ava rotates formats and never repeats the last few, matching each type to the signal it earns best.</p>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {bal.types.map((t) => (
            <li key={t.key} className="rounded-[18px] bg-white p-4 ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">
              <p className="font-serif text-[1.2rem] leading-tight text-deepred">{t.label}</p>
              <p className="mt-1 text-[12.5px]">Best for {t.best.toLowerCase()}</p>
              <div className="mt-3 flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-blush" aria-hidden>
                  <div className="h-1.5 rounded-full bg-hot" style={{ width: `${(t.n / maxN) * 100}%` }} />
                </div>
                <span className="text-[12px] font-bold text-ink">{t.n}</span>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12.5px]">{cfg.types.length} types. Counts are the last 30 days.</p>
        {canEdit && (
          <EditPanel label="Edit content types">
            <TypesEditor initial={cfg.types} isOwner={user.role === "owner"} />
          </EditPanel>
        )}
      </section>

      {/* Ava's instructions */}
      <section aria-labelledby="instructions">
        <p className="label text-deepred">How you want her to write</p>
        <h2 id="instructions" className="mt-2 text-[2.2rem] sm:text-[2.6rem]">
          Your <em>instructions</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">Anything Ava should always do or avoid, in your own words. She reads these before every draft.</p>
        {cfg.instructions.trim() && !canEdit && <p className="mt-4 whitespace-pre-line rounded-[18px] bg-white p-4 text-[14.5px] ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">{cfg.instructions}</p>}
        {canEdit && (
          <div className="mt-6 rounded-[20px] bg-white p-5 ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">
            <InstructionsEditor initial={cfg.instructions} />
          </div>
        )}
      </section>

      {/* Trend radar: emerging trends, scanned twice a day */}
      <section aria-labelledby="radar-title" id="radar" className="scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-deepred">Trend radar · scans at 7:15 am and 3:15 pm</p>
            <h2 id="radar-title" className="mt-2 text-[2.2rem] sm:text-[2.6rem]">
              Emerging <em>now</em>
            </h2>
            <p className="mt-1 max-w-2xl text-[14.5px]">
              Ava looks for trends while they&apos;re still early, keeps only those a real source backs, and tracks each one as it rises and fades. Live trends feed every draft she writes. Join one and it becomes a post set for your approval.
            </p>
            <p className="mt-1 text-[13px]">{lastScan ? `Last scan: ${formatBrisbane(lastScan.createdAt)} (${lastScan.status}).` : "No scans yet."}</p>
          </div>
          {user.role === "owner" && (
            <form action={runJobNow}>
              <input type="hidden" name="job" value="ava:radar" />
              <button className="btn btn-sm" disabled={!ai} title={ai ? "Ava scans now" : "Add the Anthropic key first"}>
                Scan now
              </button>
            </form>
          )}
        </div>
        {signals.length === 0 ? (
          <p className="mt-6 rounded-[20px] border border-dashed border-[rgb(188_0_7/0.2)] bg-white px-5 py-4 text-[14.5px]">
            {ai ? `Nothing on the radar from the last ${LIVE_DAYS} days yet. The next scan will fill this in.` : "The radar starts once the Anthropic key is added in Settings › Keys and connections. Until then, Ava uses her starting briefing below."}
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 lg:grid-cols-2">
            {signals.map((t) => (
              <li key={t.id} className={`card flex flex-col gap-2 ${t.status === "used" ? "opacity-75" : ""}`}>
                <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                  <span className="pill">{STAGE_LABEL[t.stage] ?? t.stage}</span>
                  {t.fit === "high" && <span className="pill">Strong fit</span>}
                  {t.status === "new" && <span className="pill">New</span>}
                  {t.status === "used" && <span className="pill">Joined</span>}
                  <span className="ml-auto flex items-center gap-2 text-charcoal">
                    {t.platforms.map((p) => (
                      <PlatformMark key={p} platform={p} />
                    ))}
                  </span>
                </div>
                <p className="font-serif text-[1.35rem] font-medium leading-snug text-ink">{t.name}</p>
                <p className="text-[14.5px]">{t.summary}</p>
                <p className="text-[13.5px]">
                  <strong className="text-ink">Why now.</strong> {t.whyNow}
                </p>
                <p className="text-[14px]">
                  <strong className="text-deepred">SBF angle.</strong> {t.angle}
                </p>
                {t.caution && (
                  <p className="rounded-xl bg-shell px-3 py-2 text-[13.5px]">
                    <strong>Take care.</strong> {t.caution}
                  </p>
                )}
                <p className="text-[12.5px] text-charcoal">
                  First seen {formatBrisbane(t.firstSeen)} · seen in {t.timesSeen} {t.timesSeen === 1 ? "scan" : "scans"} ·{" "}
                  {t.sources.slice(0, 3).map((s, i) => (
                    <span key={s.url}>
                      {i > 0 && ", "}
                      <a href={s.url} target="_blank" rel="noreferrer">
                        {s.title}
                      </a>
                    </span>
                  ))}
                </p>
                {canEdit && (
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                    {t.setId ? (
                      <Link href={`/create/set/${t.setId}`} className="btn btn-sm">
                        Open the drafts
                      </Link>
                    ) : (
                      <form action={draftFromSignalAction.bind(null, t.id)}>
                        <button className="btn btn-sm btn-primary">Join this trend</button>
                      </form>
                    )}
                    {t.status === "new" && (
                      <form action={signalStatusAction.bind(null, t.id, "seen")}>
                        <button className="text-[13px] font-semibold text-charcoal underline">Mark as seen</button>
                      </form>
                    )}
                    <form action={signalStatusAction.bind(null, t.id, "dismissed")}>
                      <button className="text-[13px] font-semibold text-charcoal underline">Not for us</button>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Trend briefing */}
      <section aria-labelledby="trends" className="rounded-[32px] bg-white px-6 py-10 ring-1 ring-inset ring-[rgb(237_76_60/0.24)] sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-deepred">Weekly research · Mondays 6:30 am</p>
            <h2 id="trends" className="mt-2 text-[2.2rem] sm:text-[2.6rem]">
              This week&apos;s <em>trends</em>
            </h2>
            <p className="mt-1 text-[13px]">
              {isStarting ? STARTING_BRIEFING_LABEL : `Researched ${date}.`} {lastRun ? `Last run: ${formatBrisbane(lastRun.createdAt)} (${lastRun.status}).` : ""}
            </p>
          </div>
          {user.role === "owner" && (
            <form action={runJobNow}>
              <input type="hidden" name="job" value="ava:trends" />
              <button className="btn btn-sm" disabled={!ai} title={ai ? "Ava researches now" : "Add the Anthropic key first"}>
                Research now
              </button>
            </form>
          )}
        </div>
        <p className="mt-6 max-w-3xl font-serif text-[1.45rem] font-light leading-snug text-ink">{briefing.summary}</p>
        <div className="mt-8 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          <List title="Platform changes" items={briefing.platformChanges} />
          <List title="Formats working" items={briefing.formatsWorking} />
          <List title="Conversations" items={briefing.conversations} />
          <List title="Tagline angles" items={briefing.taglineAngles} />
          <List title="Do this" items={briefing.doThis} />
          <List title="Avoid" items={briefing.avoid} />
        </div>
        {briefing.sources.length > 0 && (
          <div className="mt-8 border-t border-rosemist pt-4">
            <p className="label mb-2 text-deepred">Sources</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
              {briefing.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {!ai && (
          <p className="mt-6 text-[13.5px]">
            Ava needs the AI key to research each week and write live. <Link href="/settings#keys">Add it in Settings</Link>.
          </p>
        )}
        {canEdit && (
          <EditPanel label="Edit this week's briefing">
            <BriefingEditor initial={briefing} />
          </EditPanel>
        )}
      </section>
    </div>
  );
}
