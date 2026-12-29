"use client";
import { useRef, useState, useTransition } from "react";
import { type OwnBrand, type Stage, STAGES } from "@/lib/brand-deals-start";
import { addBrandAction, dropBrandAction, setStageAction } from "./actions";

export function StagePicker({ id, name, stage, canEdit }: { id: string; name: string; stage?: Stage; canEdit: boolean }) {
  const [now, setNow] = useState<Stage | "">(stage ?? "");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  if (!canEdit) return stage ? <span className="pill">{STAGES[stage]}</span> : null;
  return (
    <span>
      <select
        aria-label={`Where you're up to with ${name}`}
        className="select min-h-9! w-auto! rounded-[10px]! py-1! text-[13.5px]!"
        value={now}
        disabled={busy}
        onChange={(e) => {
          const before = now;
          const next = e.target.value as Stage | "";
          setNow(next);
          setError("");
          start(async () => {
            const r = await setStageAction(id, next || null);
            if ("error" in r) {
              setNow(before);
              setError(r.error);
            }
          });
        }}
      >
        <option value="">Not started</option>
        {Object.entries(STAGES).map(([k, label]) => (
          <option key={k} value={k}>
            {label}
          </option>
        ))}
      </select>
      {error && <span role="alert" className="mt-1 block text-[13px] text-ink">{error}</span>}
    </span>
  );
}

/** The brands she names herself. */
export function YourBrands({ own, stages, canEdit }: { own: OwnBrand[]; stages: Record<string, Stage>; canEdit: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const [said, setSaid] = useState<{ ok: string } | { error: string } | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      {own.length ? (
        <ul className="divide-y divide-[rgb(188_0_7/0.15)] border-y border-[rgb(188_0_7/0.15)]">
          {own.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-4">
              <div className="min-w-0">
                <p className="font-serif text-[1.4rem] font-medium leading-tight text-ink">
                  {b.link ? (
                    <a href={b.link} target="_blank" rel="noreferrer">
                      {b.name}
                    </a>
                  ) : (
                    b.name
                  )}
                </p>
                {b.why && <p className="mt-1 text-[14.5px]">{b.why}</p>}
              </div>
              <div className="flex items-center gap-4">
                <StagePicker id={b.id} name={b.name} stage={stages[b.id]} canEdit={canEdit} />
                {canEdit && (
                  <button type="button" disabled={busy} className="min-h-9 cursor-pointer text-[13.5px] underline underline-offset-4" aria-label={`Take ${b.name} off your list`} onClick={() => start(async () => setSaid(await dropBrandAction(b.id)))}>
                    Take off
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="self-start rounded-[14px] bg-shell px-5 py-6 text-[15px] text-ink">Your list is waiting. Start with something that&apos;s already in your bathroom, kitchen or handbag.</p>
      )}
      {canEdit && (
        <form
          ref={form}
          className="space-y-4 rounded-[22px] bg-white p-6 ring-1 ring-inset ring-[rgb(188_0_7/0.2)]"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const r = await addBrandAction({ name: String(f.get("name")), link: String(f.get("link")), why: String(f.get("why")) });
              setSaid(r);
              if ("ok" in r) form.current?.reset();
            });
          }}
        >
          <label className="block text-[14px] text-ink">
            Brand
            <input name="name" required maxLength={80} className="input mt-1.5" />
          </label>
          <label className="block text-[14px] text-ink">
            Their website, if you have it
            <input name="link" maxLength={600} className="input mt-1.5" />
          </label>
          <label className="block text-[14px] text-ink">
            What you love about it
            <input name="why" maxLength={400} className="input mt-1.5" />
          </label>
          <button className="btn btn-primary" disabled={busy}>
            Add this brand
          </button>
          <p aria-live="polite" className="text-[14px] text-ink">
            {said && ("ok" in said ? said.ok : said.error)}
          </p>
        </form>
      )}
    </div>
  );
}
