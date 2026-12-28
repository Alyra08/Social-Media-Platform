"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Person } from "@/lib/people";
import { addPersonAction, dropPersonAction } from "../concepts/actions";

/** Men she adds herself, well known or not. */
export function MoreMen({ people, canEdit }: { people: Person[]; canEdit: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [brings, setBrings] = useState("");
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
  if (!canEdit && !people.length) return null;
  return (
    <section aria-labelledby="more-men">
      <h2 id="more-men" className="text-[2rem] text-ink sm:text-[2.5rem]">
        Add a <em>good man</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15px]">He doesn&apos;t have to be famous. Your dad, a teacher or a mate counts. Ask him before you write about him in public.</p>
      {people.length > 0 && (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {people.map((p) => (
            <li key={p.id} className="rounded-[22px] bg-white p-5 ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">
              <h3 className="text-[1.5rem] font-medium leading-tight text-ink">{p.name}</h3>
              <p className="mt-1.5 text-[14.5px]">{p.brings}</p>
              {canEdit && (
                <button type="button" disabled={busy} onClick={() => send(() => dropPersonAction(p.id, "goodMen"))} aria-label={`Take ${p.name} off the list`} className="mt-1 min-h-10 cursor-pointer text-[13px] font-semibold text-ink underline underline-offset-4">
                  Take off
                </button>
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
              () => addPersonAction({ name, brings }, "goodMen"),
              () => {
                setName("");
                setBrings("");
              },
            );
          }}
        >
          <label className="text-[14.5px] font-semibold text-ink">
            Name
            <input className="input mt-1" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="text-[14.5px] font-semibold text-ink">
            What he does well
            <input className="input mt-1" required maxLength={400} value={brings} onChange={(e) => setBrings(e.target.value)} />
          </label>
          <button className="btn btn-primary mb-1.5" disabled={busy}>
            Add him
          </button>
        </form>
      )}
      <p role="status" className="mt-3 text-[14px] font-semibold text-ink">
        {said}
      </p>
    </section>
  );
}
