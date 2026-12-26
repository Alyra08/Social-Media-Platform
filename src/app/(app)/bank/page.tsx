import Link from "next/link";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai/client";
import { BANK_LIMITS, listBanks, mondayOf } from "@/lib/content-bank";
import { DEFAULT_SIZES, SIZE_OPTIONS, STYLE_PRESETS } from "@/lib/design/presets";
import { PageHeader } from "@/components/ui";
import { createBankAction } from "./actions";
import { PendingButton } from "./pending-button";

export const dynamic = "force-dynamic";

const OFFSET = 10 * 3600_000;
const isoLocal = (d: Date) => new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
const fmt = (d: Date) => d.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short", year: "numeric" });

export default async function BankPage({ searchParams }: { searchParams: Promise<{ focus?: string | string[]; weeks?: string | string[]; perWeek?: string | string[] }> }) {
  // The Strategy page links here with the month's focus filled in. Nothing is planned until the form is sent.
  const q = await searchParams;
  const pre = (v: unknown, min: number, max: number, fallback: number) => (typeof v === "string" && Number(v) >= min && Number(v) <= max ? Math.round(Number(v)) : fallback);
  const focus = typeof q.focus === "string" ? q.focus.slice(0, 600) : "";
  await requireUser("viewer");
  const db = await getDb();
  const banks = await listBanks(db);
  const nextMonday = isoLocal(new Date(mondayOf(new Date()).getTime() + 7 * 86400_000));
  const groups = [...new Set(SIZE_OPTIONS.map((s) => s.group))];
  const live = aiEnabled();

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Create"
        title="Content bank. Weeks ahead, ready to go."
        emphasis="Weeks ahead, ready to go."
        description="Plan weeks of evergreen posts in one go: ideas balanced across Ava's pillars, drafted for every platform, approved in batches and spread through the calendar. Daily news posts are added on top."
      />

      {banks.length > 0 && (
        <section aria-labelledby="plans">
          <h2 id="plans" className="text-2xl">
            Your plans
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {banks.map((b) => (
              <li key={b.id}>
                <Link href={`/bank/${b.id}`} className="card card-link block h-full no-underline">
                  <p className="label text-deepred">{b.isDemo ? "Sample ideas" : "Ava's ideas"}</p>
                  <p className="mt-2 font-serif text-[1.45rem] font-medium leading-tight text-ink">{b.name}</p>
                  <p className="mt-2 text-[14px]">
                    From {fmt(b.startDate)} · {b.weeks} {b.weeks === 1 ? "week" : "weeks"} · {b.ideasPerWeek} a week
                  </p>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-shell" aria-hidden>
                    <div className="h-full rounded-full bg-deepred" style={{ width: `${b.ideas ? Math.round((b.drafted / b.ideas) * 100) : 0}%` }} />
                  </div>
                  <p className="mt-2 text-[13.5px]">
                    {b.drafted} of {b.ideas} ideas drafted
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="new-plan" className="card md:p-8">
        <h2 id="new-plan" className="text-2xl">
          {banks.length ? "Plan another stretch" : "Plan your first stretch"}
        </h2>
        <p className="mt-1 max-w-2xl text-[15px]">
          Each idea becomes one post set: a post and a design for every size you pick. Nothing is drafted, sent or scheduled until you say so, and every post still needs your approval.
        </p>
        {!live && (
          <p role="note" className="mt-4 rounded-2xl bg-shell px-4 py-3 text-[14.5px]">
            <strong>Demo mode.</strong> Without the Anthropic key, ideas are simple starting points built from your pillars, and drafts are clearly marked samples that can&apos;t be posted to real accounts. Add the key in Settings → Keys and connections for Ava&apos;s real ideas and captions.
          </p>
        )}

        <form action={createBankAction} className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <label className="block text-[13px] font-bold text-ink">
              Starts the week of
              <input type="date" name="start" defaultValue={nextMonday} required className="input mt-2" />
            </label>
            <label className="block text-[13px] font-bold text-ink">
              Weeks
              <input type="number" name="weeks" min={BANK_LIMITS.minWeeks} max={BANK_LIMITS.maxWeeks} defaultValue={pre(q.weeks, BANK_LIMITS.minWeeks, BANK_LIMITS.maxWeeks, 8)} required className="input mt-2" />
            </label>
            <label className="block text-[13px] font-bold text-ink">
              Ideas a week
              <input type="number" name="perWeek" min={BANK_LIMITS.minPerWeek} max={BANK_LIMITS.maxPerWeek} defaultValue={pre(q.perWeek, BANK_LIMITS.minPerWeek, BANK_LIMITS.maxPerWeek, 5)} required className="input mt-2" />
            </label>
            <label className="block text-[13px] font-bold text-ink">
              Look
              <select name="style" defaultValue="auto" className="select mt-2">
                <option value="auto">Let Ava choose for each idea</option>
                {STYLE_PRESETS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset>
            <legend className="text-[13px] font-bold text-ink">Sizes for each idea (up to {BANK_LIMITS.maxSizes})</legend>
            <div className="mt-3 space-y-3">
              {groups.map((g) => (
                <div key={g} className="flex flex-wrap items-center gap-2">
                  <span className="w-full text-[12px] font-bold uppercase tracking-wide text-charcoal sm:w-48">{g}</span>
                  {SIZE_OPTIONS.filter((s) => s.group === g).map((s) => (
                    <label
                      key={s.key}
                      className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink ring-1 ring-inset ring-[rgb(59_42_48/0.24)] hover:ring-ink has-[:checked]:bg-deepred has-[:checked]:text-white has-[:checked]:ring-deepred has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-deepred"
                    >
                      <input type="checkbox" name="sizes" value={s.key} defaultChecked={DEFAULT_SIZES.includes(s.key)} className="sr-only" />
                      {s.label}
                      <span className="font-normal opacity-80">{s.ratio}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-[13px] font-bold text-ink">
              Name <span className="font-normal text-charcoal">(optional)</span>
              <input name="name" maxLength={80} placeholder="Summer launch run" className="input mt-2" />
            </label>
            <label className="block text-[13px] font-bold text-ink">
              Anything to weave in <span className="font-normal text-charcoal">(optional)</span>
              <textarea name="focus" defaultValue={focus} maxLength={600} rows={2} placeholder="Our first circle in February, the Sunday note, new-year money confidence" className="textarea mt-2" />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <PendingButton busy="Planning ideas…">
              <span aria-hidden>✦</span> Plan the ideas
            </PendingButton>
            <p className="max-w-xl text-[13.5px]">Planning takes a moment, and you&apos;ll see every idea before anything is drafted. Posts go to each platform&apos;s best times and keep your spacing rules, so on platforms with fewer good slots (LinkedIn, X) extra posts move to the next free slot.</p>
          </div>
        </form>
      </section>
    </div>
  );
}
