"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CountUp } from "@/components/motion";
import { adNotes, type AdTrial, bestTrial, dollars, keptRate, perFollow, perThousand, READY } from "@/lib/widen-plan";
import { addTrialAction, dropTrialAction, tickReadyAction } from "./actions";

type Reply = { ok: string } | { error: string };

/** Five things to have in place first. The ring closes as she ticks them. */
export function Ready({ ticked, out, canEdit }: { ticked: string[]; out: number; canEdit: boolean }) {
  const [on, setOn] = useState(ticked);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const C = 2 * Math.PI * 42;
  const n = READY.filter((r) => on.includes(r.id)).length;
  const flip = (id: string) => {
    const before = on;
    const next = !on.includes(id);
    setOn(next ? [...on, id] : on.filter((x) => x !== id));
    setError("");
    start(async () => {
      const r: Reply = await tickReadyAction(id, next);
      if ("ok" in r) return;
      setOn(before);
      setError(r.error);
    });
  };
  return (
    <div className="grid items-center gap-6 rounded-[22px] bg-white p-5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-9 sm:p-7">
      <div className="relative mx-auto h-36 w-36">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--poster-pink)" strokeOpacity="0.45" strokeWidth="9" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--lipstick-red)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(n / READY.length) * C} ${C}`} opacity={n ? 1 : 0} style={{ transition: "stroke-dasharray 0.5s ease" }} />
        </svg>
        <p className="absolute inset-0 flex flex-col items-center justify-center text-[13px]" aria-live="polite">
          <CountUp value={n} className="font-serif text-[2.6rem] font-medium leading-none text-ink lining-nums" />
          of {READY.length}
        </p>
      </div>
      <div>
        <p className="font-serif text-[1.5rem] font-medium leading-tight text-ink">{n === READY.length ? "You're ready to try one." : n === 0 ? "Keep your money for now." : `${READY.length - n} to go before you spend anything.`}</p>
        <ul className="mt-3 divide-y divide-[rgb(188_0_7/0.15)]">
          {READY.map((r) => (
            <li key={r.id}>
              <label className={`flex min-h-11 items-start gap-3 py-2.5 ${canEdit ? "cursor-pointer" : ""}`}>
                <input type="checkbox" checked={on.includes(r.id)} disabled={!canEdit || busy} onChange={() => flip(r.id)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-signal)]" />
                <span className="text-[14.5px] leading-snug">
                  <span className="font-semibold text-ink">{r.ask}</span>
                  <span className="block text-[13.5px]">
                    {r.why}
                    {r.id === "posts" && ` The studio can see ${out} out so far.`}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        {error && <p role="alert" className="mt-2 text-[14px] font-semibold text-ink">{error}</p>}
      </div>
    </div>
  );
}

/** What it would cost, before she opens Instagram. */
export function Cost() {
  const [day, setDay] = useState("5");
  const [days, setDays] = useState("7");
  const total = Number(day) > 0 && Number(days) > 0 ? Number(day) * Number(days) : null;
  return (
    <div className="rounded-[22px] bg-peachcream p-5 sm:p-7">
      <h3 className="text-[1.6rem] font-medium text-ink">What it would cost</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-[14px] font-semibold text-ink">
          Dollars a day
          <input type="number" min={1} step="1" inputMode="decimal" className="input mt-1" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label className="text-[14px] font-semibold text-ink">
          Number of days
          <input type="number" min={1} step="1" inputMode="numeric" className="input mt-1" value={days} onChange={(e) => setDays(e.target.value)} />
        </label>
      </div>
      <p aria-live="polite" className="mt-4 font-serif text-[2.4rem] font-medium leading-none text-ink lining-nums">
        {total === null ? "Add both" : dollars(total)}
      </p>
      <p className="mt-2 text-[13.5px]">Before any tax or charges. These are example numbers, so put in your own. Set an end date, or it can keep going.</p>
    </div>
  );
}

/** The words of an ad, read against Meta's rules as she types. */
export function AdWords() {
  const [text, setText] = useState("");
  const notes = adNotes(text);
  return (
    <div className="rounded-[22px] bg-shell p-5 sm:p-7">
      <label className="block">
        <span className="font-serif text-[1.6rem] font-medium text-ink">Will Meta say no?</span>
        <textarea className="textarea mt-3" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the words of the post" />
      </label>
      <div aria-live="polite" className="mt-3 text-[14.5px]">
        {!text.trim() ? (
          <p>It&apos;s read here on your computer, and nothing is saved.</p>
        ) : notes.length === 0 ? (
          <p className="text-ink">Nothing stands out. Meta still makes the decision.</p>
        ) : (
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.found}>
                <strong className="block text-ink">{n.found}</strong>
                {n.fix}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const EMPTY = { name: "", spent: "", reached: "", follows: "", kept: "" };
const FIELDS = [
  ["spent", "Dollars spent", "0.01"],
  ["reached", "People reached", "1"],
  ["follows", "New followers", "1"],
  ["kept", "Shares and saves", "1"],
] as const;

/** Every ad she's tried, so the next one is a better guess. */
export function Trials({ trials, canEdit }: { trials: AdTrial[]; canEdit: boolean }) {
  const router = useRouter();
  const [f, setF] = useState(EMPTY);
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();
  const best = bestTrial(trials);
  const send = (job: () => Promise<Reply>, done?: () => void) =>
    start(async () => {
      const r = await job();
      setSaid("ok" in r ? r.ok : r.error);
      if (!("ok" in r)) return;
      done?.();
      router.refresh();
    });
  return (
    <div className="space-y-5">
      {trials.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {trials.map((t) => {
            const each = perFollow(t);
            return (
              <li key={t.id} className={`rounded-[22px] p-5 ${t.id === best ? "bg-blush" : "bg-shell"}`}>
                {t.id === best && <p className="label text-deepred">Kept the most</p>}
                <h3 className="text-[1.4rem] font-medium leading-tight text-ink">{t.name}</h3>
                <dl className="mt-3 space-y-1 text-[14px] [&_dd]:font-semibold [&_dd]:text-ink [&_div]:flex [&_div]:justify-between [&_div]:gap-4">
                  <div><dt>Spent</dt><dd>{dollars(t.spent)}</dd></div>
                  <div><dt>To reach 1,000 people</dt><dd>{dollars(perThousand(t))}</dd></div>
                  <div><dt>For each new follower</dt><dd>{each === null ? "No new followers" : dollars(each)}</dd></div>
                  <div><dt>Kept, for every 1,000</dt><dd>{keptRate(t).toFixed(1)}</dd></div>
                </dl>
                {canEdit && (
                  <button type="button" disabled={busy} onClick={() => send(() => dropTrialAction(t.id))} aria-label={`Take off ${t.name}`} className="mt-1 min-h-10 cursor-pointer text-[13px] font-semibold text-ink underline underline-offset-4">
                    Take off
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {canEdit && (
        <form
          className="rounded-[22px] p-5 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] sm:p-7"
          onSubmit={(e) => {
            e.preventDefault();
            send(
              () => addTrialAction({ name: f.name, spent: Number(f.spent), reached: Number(f.reached), follows: Number(f.follows), kept: Number(f.kept) }),
              () => setF(EMPTY),
            );
          }}
        >
          <label className="block text-[14px] font-semibold text-ink">
            Which post was it?
            <input required maxLength={120} className="input mt-1" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {FIELDS.map(([k, label, step]) => (
              <label key={k} className="text-[14px] font-semibold text-ink">
                {label}
                <input required type="number" min={0} step={step} inputMode="decimal" className="input mt-1" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button className="btn btn-primary" disabled={busy}>
              Save this one
            </button>
            <p role="status" className="text-[14px] font-semibold text-ink">
              {said}
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
