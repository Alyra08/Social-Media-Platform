import { Chevron } from "@/components/chevron";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { bankDetail, type BankStage } from "@/lib/content-bank";
import { getAvaConfig, labelFor } from "@/lib/ava";
import { sizeByKey, sizeName } from "@/lib/design/presets";
import { formatBrisbane } from "@/lib/scheduling";
import { PageHeader } from "@/components/ui";
import { deleteBankAction, draftBankAction, editItemAction, scheduleBankAction, sendBankAction, skipItemAction } from "../actions";
import { PendingButton } from "../pending-button";

export const dynamic = "force-dynamic";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const fmtDay = (d: Date) => d.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short" });

const STAGE: Record<BankStage, { label: string; cls: string }> = {
  planned: { label: "Idea", cls: "pill" },
  failed: { label: "Couldn't draft", cls: "pill-red pill" },
  skipped: { label: "Skipped", cls: "pill" },
  drafted: { label: "Drafted", cls: "pill-ink pill" },
  awaiting: { label: "Awaiting approval", cls: "pill-red pill" },
  changes: { label: "Needs changes", cls: "pill" },
  approved: { label: "Approved", cls: "pill-ok pill" },
  scheduled: { label: "Scheduled", cls: "pill-ok pill" },
  published: { label: "✓ Published", cls: "pill-ok pill" },
};

export default async function BankDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("viewer");
  const { id } = await params;
  const db = await getDb();
  const [detail, ava] = await Promise.all([bankDetail(db, id), getAvaConfig(db)]);
  if (!detail) notFound();
  const { bank, rows, totals } = detail;
  const canEdit = user.role !== "viewer";
  const isOwner = user.role === "owner";
  const toDraft = totals.planned;
  const weeks = Array.from({ length: bank.weeks }, (_, w) => ({ w, start: new Date(bank.startDate.getTime() + w * 7 * 86400_000), items: rows.filter((r) => r.week === w) }));

  // Pillar mix of the ideas still in the plan, against Ava's targets.
  const inPlan = rows.filter((r) => r.stage !== "skipped");
  const mix = ava.pillars.map((p) => ({ ...p, n: inPlan.filter((r) => r.pillar === p.key).length })).filter((p) => p.n);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`Content bank${bank.isDemo ? " · sample ideas" : ""}`}
        title={bank.name}
        description={
          <>
            {bank.weeks} {bank.weeks === 1 ? "week" : "weeks"} from {fmtDay(bank.startDate)} · {bank.ideasPerWeek} ideas a week · {bank.sizes.map((k) => { const s = sizeByKey(k); return s ? sizeName(s) : k; }).join(", ")}
            {bank.focus ? <> · Weaving in: {bank.focus}</> : null}
          </>
        }
      >
        <Link href="/bank" className="btn btn-sm">
          All plans
        </Link>
        <Link href="/planner" className="btn btn-sm">
          Planner
        </Link>
      </PageHeader>

      {/* Where it's up to, in the order the work happens. */}
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5" aria-label="Progress">
        {[
          { label: "To draft", n: totals.planned },
          { label: "Drafted", n: totals.drafted },
          { label: "Awaiting approval", n: totals.awaiting + totals.changes, href: "/content" },
          { label: "Approved", n: totals.approved },
          { label: "Scheduled or live", n: totals.scheduled, href: "/planner" },
        ].map((s, i) => (
          <li key={s.label} className="card">
            <p className="label text-deepred">
              {i + 1}. {s.label}
            </p>
            <p className="kpi mt-2">{s.n}</p>
            {s.href && s.n > 0 && (
              <Link href={s.href} className="text-[13px] font-bold">
                Open <Chevron />
              </Link>
            )}
          </li>
        ))}
      </ol>

      {canEdit && (
        <section aria-label="Next steps" className="card flex flex-wrap items-end gap-x-6 gap-y-4">
          {toDraft > 0 && (
            <form action={draftBankAction.bind(null, bank.id)} className="flex flex-wrap items-end gap-3">
              <label className="block text-[13px] font-bold text-ink">
                Draft the next
                <select name="count" defaultValue={String(bank.ideasPerWeek)} className="select mt-2 w-auto">
                  <option value={bank.ideasPerWeek}>week ({Math.min(bank.ideasPerWeek, toDraft)} ideas)</option>
                  {toDraft > bank.ideasPerWeek && <option value={bank.ideasPerWeek * 2}>two weeks ({Math.min(bank.ideasPerWeek * 2, toDraft)} ideas)</option>}
                  {toDraft > bank.ideasPerWeek * 2 && <option value={toDraft}>all {toDraft} ideas (takes a while)</option>}
                </select>
              </label>
              <PendingButton busy="Drafting…">Draft</PendingButton>
            </form>
          )}
          {totals.drafted > 0 && (
            <form action={sendBankAction.bind(null, bank.id)}>
              <PendingButton busy="Sending…" className={toDraft ? "btn" : "btn btn-primary"}>
                Send {totals.drafted} drafted {totals.drafted === 1 ? "idea" : "ideas"} for approval
              </PendingButton>
            </form>
          )}
          {isOwner && totals.approved > 0 && (
            <form action={scheduleBankAction.bind(null, bank.id)}>
              <PendingButton busy="Scheduling…" className="btn btn-primary">
                Schedule {totals.approved} approved
              </PendingButton>
            </form>
          )}
          <p className="basis-full text-[13.5px]">
            Approve posts in <Link href="/content">Content approval</Link> and <Link href="/design">Design approval</Link> as usual. Approved posts keep their planned slot in their week.
          </p>
        </section>
      )}

      {mix.length > 0 && (
        <section aria-labelledby="mix">
          <h2 id="mix" className="text-xl">
            Pillar mix
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {mix.map((p) => (
              <li key={p.key} className="pill">
                {p.label} · {p.n} <span className="opacity-70">({inPlan.length ? Math.round((p.n / inPlan.length) * 100) : 0}% · target {Math.round(p.target * 100)}%)</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {weeks.map(({ w, start, items }) => (
        <section key={w} aria-labelledby={`week-${w}`}>
          <h2 id={`week-${w}`} className="text-2xl">
            Week {w + 1} <span className="font-sans text-[15px] font-normal text-charcoal">from {fmtDay(start)}</span>
          </h2>
          <ul className="mt-3 grid gap-3 lg:grid-cols-2">
            {items.map((r) => {
              const st = STAGE[r.stage];
              const editable = canEdit && ["planned", "failed"].includes(r.status);
              return (
                <li key={r.id} className={`card flex flex-col gap-2 ${r.stage === "skipped" ? "opacity-60" : ""}`}>
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                    <span className="font-bold text-ink">{DAYS[r.day]}</span>
                    <span>·</span>
                    <span>{labelFor(r.pillar, ava.pillars) ?? r.pillar}</span>
                    <span>·</span>
                    <span>{labelFor(r.contentType, ava.types) ?? r.contentType}</span>
                    <span className={`${st.cls} ml-auto`}>{st.label}</span>
                  </div>
                  <p className="font-serif text-[1.2rem] font-medium leading-snug text-ink">{r.title}</p>
                  <p className="text-[14.5px]">{r.angle}</p>
                  {r.error && r.stage === "failed" && <p className="text-[13px] text-deepred">{r.error}</p>}
                  {r.firstAt && <p className="text-[13px]">First post {formatBrisbane(r.firstAt)}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-1 text-[13.5px]">
                    {r.setId && (
                      <Link href={`/create/set/${r.setId}`} className="font-bold">
                        Open {r.posts.length} {r.posts.length === 1 ? "post" : "posts"} <Chevron />
                      </Link>
                    )}
                    {editable && (
                      <details className="w-full">
                        <summary className="cursor-pointer font-semibold">Edit idea</summary>
                        <form action={editItemAction.bind(null, bank.id, r.id)} className="mt-3 space-y-2">
                          <input name="title" defaultValue={r.title} maxLength={120} required className="input" aria-label="Title" />
                          <textarea name="angle" defaultValue={r.angle} maxLength={600} rows={3} className="textarea" aria-label="Angle" />
                          <button className="btn btn-sm">Save idea</button>
                        </form>
                      </details>
                    )}
                    {canEdit && r.status !== "drafted" && (
                      <form action={skipItemAction.bind(null, bank.id, r.id, r.status !== "skipped")}>
                        <button className="text-[13px] font-semibold text-charcoal underline">{r.status === "skipped" ? "Bring back" : "Skip"}</button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {isOwner && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[rgb(59_42_48/0.24)] pt-6 text-[13.5px]">
          <form action={deleteBankAction.bind(null, bank.id, false)}>
            <button className="font-semibold text-charcoal underline">Delete this plan, keep its drafts</button>
          </form>
          {totals.drafted > 0 && (
            <form action={deleteBankAction.bind(null, bank.id, true)}>
              <button className="font-semibold text-charcoal underline">Delete this plan and its {totals.drafted} unsent {totals.drafted === 1 ? "draft" : "drafts"}</button>
            </form>
          )}
          <span className="text-[13px]">Posts already sent for approval, scheduled or live always stay.</span>
        </div>
      )}
    </div>
  );
}
