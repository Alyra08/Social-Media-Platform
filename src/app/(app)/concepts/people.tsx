"use client";
import { PhotoCredits, Portrait } from "@/components/portrait";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type Person, THREAD } from "@/lib/people";
import { addPersonAction, dropPersonAction } from "./actions";

const PAIR = ["bg-shell", "bg-peachcream", "bg-candy", "bg-rosemist", "bg-peach"];
const DOT = ["bg-blush text-deepred", "bg-gold text-ink", "bg-rose text-ink", "bg-hot text-white", "bg-tangerine text-white"];

/** People who feel like SBF: what each one brings, and how SBF does it in its own way. */
export function People({ people, canEdit }: { people: Person[]; canEdit: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [brings, setBrings] = useState("");
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();
  const send = (job: () => Promise<{ ok: string } | { error: string }>, then?: () => void) =>
    start(async () => {
      const r = await job();
      setSaid("ok" in r ? r.ok : r.error);
      if (!("ok" in r)) return;
      then?.();
      router.refresh();
    });
  return (
    <section id="people" aria-labelledby="people-title" className="scroll-mt-6">
      <h2 id="people-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
        People who feel like <em>SBF</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15.5px]">Who you think of when you think of your brand. Ava writes towards their qualities. She&apos;s never given their names, so none can end up in a post.</p>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {people.map((p, i) => (
          <li key={p.id} className={`flex gap-4 rounded-[22px] p-5 sm:p-6 ${PAIR[i % PAIR.length]}`}>
            <Portrait id={p.id} name={p.name} tone={DOT[i % DOT.length]} />
            <div className="min-w-0 text-[14.5px] leading-snug">
              <h3 className="text-[1.6rem] font-medium leading-tight text-ink">{p.name}</h3>
              <p className="mt-1.5">{p.brings}</p>
              {p.ours && (
                <p className="mt-2 text-ink">
                  <strong>In SBF.</strong> {p.ours}
                </p>
              )}
              {canEdit && (
                <button type="button" disabled={busy} onClick={() => send(() => dropPersonAction(p.id))} className="mt-1 min-h-10 cursor-pointer text-[13px] font-semibold text-ink underline underline-offset-4" aria-label={`Take ${p.name} off the list`}>
                  Take off
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <PhotoCredits people={people} />
      <div className="mt-4 grid gap-6 rounded-[22px] p-5 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] sm:p-7 lg:grid-cols-2">
        <div>
          <h3 className="text-[1.5rem] font-medium text-ink">What your first five share</h3>
          <ul className="mt-3 space-y-1.5 font-serif text-[1.3rem] font-medium italic leading-snug text-ink">
            {THREAD.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        {canEdit && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(
                () => addPersonAction({ name, brings }),
                () => {
                  setName("");
                  setBrings("");
                },
              );
            }}
          >
            <h3 className="text-[1.5rem] font-medium text-ink">Add someone</h3>
            <label className="block text-[14.5px] font-semibold text-ink">
              Name
              <input className="input mt-1" maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block text-[14.5px] font-semibold text-ink">
              What you love about them
              <input className="input mt-1" maxLength={400} required value={brings} onChange={(e) => setBrings(e.target.value)} />
            </label>
            <button className="btn btn-primary" disabled={busy}>
              Add them
            </button>
          </form>
        )}
        <p role="status" className="text-[14px] font-semibold text-ink empty:hidden lg:col-span-2">
          {said}
        </p>
      </div>
    </section>
  );
}
