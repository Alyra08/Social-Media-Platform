"use client";
import { Chevron } from "@/components/chevron";
import { useState, useTransition } from "react";
import { DEFAULT_MONEY, lowestPoint, moneyResults, MONEY_MONTHS, OFFERS, profitableFrom, type MoneyPlan, type OfferKey } from "@/lib/strategy-plan";
import { saveMoneyAction } from "./actions";

const money = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-AU")}`;
const cell = "h-10 w-full min-w-[4.2rem] rounded-[10px] border border-[rgb(59_42_48/0.3)] bg-white px-3 text-right text-[14px] tabular-nums text-ink hover:border-ink";

function Num({ value, onChange, label, step = 1 }: { value: number; onChange: (n: number) => void; label: string; step?: number }) {
  return <input type="number" inputMode="decimal" min={0} step={step} value={Number.isFinite(value) ? value : 0} aria-label={label} onFocus={(e) => e.target.select()} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} className={cell} />;
}

/** The money plan: change any number and the six months update straight away. Nothing is stored until Save. */
export function MoneyCalculator({ initial, isExample, canSave }: { initial: MoneyPlan; isExample: boolean; canSave: boolean }) {
  const [p, setP] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [busy, start] = useTransition();
  const rows = moneyResults(p);
  const from = profitableFrom(rows);
  const last = rows[rows.length - 1];
  const low = lowestPoint(rows, p.setup);
  const change = (next: MoneyPlan) => {
    setP(next);
    setDirty(true);
  };
  const setOne = (g: "price" | "cost", k: OfferKey, n: number) => change({ ...p, [g]: { ...p[g], [k]: n } });
  const setVol = (k: OfferKey, i: number, n: number) => change({ ...p, volume: { ...p.volume, [k]: p.volume[k].map((v, j) => (j === i ? Math.round(n) : v)) } });

  return (
    <div className="card md:p-8">
      <div aria-live="polite">
        <p className="font-serif text-[1.7rem] font-medium leading-tight text-ink sm:text-[2.1rem]">
          {from ? (
            <>
              With these numbers, SBF pays its way from <em className="text-deepred">{from.toLowerCase()}</em>.
            </>
          ) : (
            <>
              With these numbers, SBF is <em className="text-deepred">not yet paying its way</em> after six months.
            </>
          )}
        </p>
        <p className="mt-2 max-w-3xl text-[15px]">
          {p.ownPay > 0 ? `That includes paying yourself ${money(p.ownPay)} a month.` : "That doesn't include paying yourself anything."}{" "}
          {low.short > 0 && `At the lowest point, ${low.month ? `by the end of ${low.month.toLowerCase()}` : "before you start"}, you'd be ${money(low.short)} down, so that's what you'd need behind you. `}
          {last.total < 0 ? `After six months you'd still have ${money(-last.total)} to earn back.` : `After six months you'd be ${money(last.total)} ahead.`}
        </p>
        {isExample && !dirty && (
          <p role="note" className="mt-4 rounded-[8px] bg-peachcream px-4 py-3 text-[14.5px] text-ink">
            <strong>These are example numbers, not a forecast.</strong> Replace the prices, costs and bookings with your own.
          </p>
        )}
      </div>

      <p className="mt-6 text-[14px] font-bold lg:hidden">Swipe across for each month <Chevron /></p>
      <div className="relative mt-3 overflow-x-auto lg:mt-6" tabIndex={0} role="region" aria-label="Money plan by month">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <thead>
            <tr className="align-bottom text-[12.5px] font-bold text-ink">
              <th scope="col" className="pb-2 pr-3">Offer</th>
              <th scope="col" className="px-1 pb-2">Price $</th>
              <th scope="col" className="px-1 pb-2">Cost to you $</th>
              {MONEY_MONTHS.map((m) => (
                <th scope="col" key={m} className="px-1 pb-2 pr-3 text-right">{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {OFFERS.map((o) => (
              <tr key={o.key}>
                <th scope="row" className="min-w-[9.5rem] py-1 pr-3 font-semibold">{o.label}</th>
                <td className="px-1 py-1"><Num label={`${o.label}: price`} step={0.5} value={p.price[o.key]} onChange={(n) => setOne("price", o.key, n)} /></td>
                <td className="px-1 py-1"><Num label={`${o.label}: cost to you`} step={0.5} value={p.cost[o.key]} onChange={(n) => setOne("cost", o.key, n)} /></td>
                {MONEY_MONTHS.map((m, i) => (
                  <td key={m} className="px-1 py-1"><Num label={`${o.label}: ${o.unit} in ${m.toLowerCase()}`} value={p.volume[o.key][i]} onChange={(n) => setVol(o.key, i, n)} /></td>
                ))}
              </tr>
            ))}
          </tbody>
          <tbody className="tabular-nums">
            {(
              [
                ["Money in", (r) => r.income],
                ["Costs", (r) => -r.costs],
                ["Your pay", (r) => -r.ownPay],
              ] as [string, (r: (typeof rows)[number]) => number][]
            ).map(([label, get], ri) => (
              <tr key={label} className={ri === 0 ? "border-t border-[rgb(188_0_7/0.2)]" : ""}>
                <th scope="row" colSpan={3} className={`font-semibold ${ri === 0 ? "pt-4" : "pt-1.5"}`}>{label}</th>
                {rows.map((r) => (
                  <td key={r.month} className={`pr-4 text-right ${ri === 0 ? "pt-4" : "pt-1.5"}`}>{money(get(r))}</td>
                ))}
              </tr>
            ))}
            <tr className="text-[15.5px] font-bold">
              <th scope="row" colSpan={3} className="pt-3">Left over that month</th>
              {rows.map((r) => (
                <td key={r.month} className={`pr-4 pt-3 text-right ${r.result > 0 ? "text-deepred" : ""}`}>{money(r.result)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-4 border-t border-[rgb(188_0_7/0.2)] pt-6 sm:grid-cols-3">
        {(
          [
            ["running", "Running costs a month", "Software, insurance, phone"],
            ["ownPay", "What you pay yourself a month", "Your time counts"],
            ["setup", "One-off set-up", "Before the first circle"],
          ] as ["running" | "ownPay" | "setup", string, string][]
        ).map(([k, label, hint]) => (
          <div key={k}>
            <p className="text-[13.5px] font-bold">{label}</p>
            <p className="mb-2 text-[13px]">{hint}</p>
            <Num label={label} step={10} value={p[k]} onChange={(n) => change({ ...p, [k]: n })} />
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {canSave && (
          <button type="button" className="btn btn-primary" disabled={busy || !dirty} onClick={() => start(async () => { await saveMoneyAction(p); setDirty(false); })}>
            {busy ? "Saving…" : dirty ? "Save my numbers" : isExample ? "Change a number to save" : "✓ Saved"}
          </button>
        )}
        <button type="button" className="btn" onClick={() => change(DEFAULT_MONEY)}>Back to the example</button>
        <p className="max-w-md text-[13px]">Before tax and GST. Ask an accountant before you rely on it.</p>
      </div>
    </div>
  );
}
