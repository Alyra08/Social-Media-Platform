"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CopyButton } from "@/components/copy-button";
import { type Guest, inviteMessage, STAGES } from "@/lib/podcast";
import { dropGuestAction, moveGuestAction, saveGuestAction } from "./actions";

/** Who she'd love to talk to, and where each one is up to. */
export function Guests({ guests, canEdit }: { guests: Guest[]; canEdit: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();
  const send = (job: () => Promise<{ ok: string } | { error: string }>, done?: () => void) =>
    start(async () => {
      const r = await job();
      setSaid("ok" in r ? r.ok : r.error);
      if ("ok" in r) {
        done?.();
        router.refresh();
      }
    });
  return (
    <section id="guests" aria-labelledby="guests-title" className="scroll-mt-6">
      <h2 id="guests-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
        Women you&apos;d love to <em>meet</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15px]">Start with women nobody has heard of. The well-known ones are easier to ask once there&apos;s something to send them.</p>
      {guests.length > 0 && (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {guests.map((g) => (
            <li key={g.id} className="rounded-[22px] bg-white p-5 ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">
              <h3 className="text-[1.5rem] font-medium leading-tight text-ink">{g.name}</h3>
              {g.why && <p className="mt-1 text-[14.5px]">{g.why}</p>}
              {canEdit ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select aria-label={`Where ${g.name} is up to`} className="select !w-auto" value={g.stage} disabled={busy} onChange={(e) => { const to = e.target.value; send(() => moveGuestAction(g.id, to)); }}>
                    {STAGES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  {g.stage === STAGES[0] && <CopyButton text={inviteMessage(g.name)}>Copy the invitation</CopyButton>}
                  <button type="button" disabled={busy} onClick={() => send(() => dropGuestAction(g.id))} aria-label={`Take ${g.name} off the list`} className="min-h-10 cursor-pointer px-1 text-[13px] font-semibold text-ink underline underline-offset-4">
                    Take off
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-[13px] font-semibold text-ink">{g.stage}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <form
          className="mt-5 grid gap-3 rounded-[22px] bg-shell p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            send(
              () => saveGuestAction({ name, why }),
              () => {
                setName("");
                setWhy("");
              },
            );
          }}
        >
          <label className="text-[14.5px] font-semibold text-ink">
            Her name
            <input className="input mt-1" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="text-[14.5px] font-semibold text-ink">
            What you&apos;d like to know about her
            <input className="input mt-1" maxLength={400} value={why} onChange={(e) => setWhy(e.target.value)} />
          </label>
          <button className="btn btn-primary mb-1.5" disabled={busy}>
            Add her
          </button>
        </form>
      )}
      <p role="status" className="mt-3 text-[14px] font-semibold text-ink">
        {said}
      </p>
    </section>
  );
}
