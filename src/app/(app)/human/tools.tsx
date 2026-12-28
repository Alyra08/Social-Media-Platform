"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { humanNotes, type OwnWord, WORD_PROMPTS } from "@/lib/human";
import { addOwnWordAction, dropOwnWordAction } from "./actions";

/** The way she really talks, so drafts start from her and not from everybody. */
export function OwnWords({ words, canEdit }: { words: OwnWord[]; canEdit: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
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
    <section aria-labelledby="own-title">
      <h2 id="own-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
        Things you <em>really say</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15px]">Type them the way you&apos;d say them, wonky grammar and all. Ava reads these before she writes. Ten good ones will change how she sounds more than any setting.</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        {canEdit && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(
                () => addOwnWordAction(text),
                () => setText(""),
              );
            }}
          >
            <label className="block text-[14.5px] font-semibold text-ink">
              In your own words
              <textarea className="textarea mt-1" rows={4} maxLength={400} required value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <button className="btn btn-primary mt-3" disabled={busy || !text.trim()}>
              Keep it
            </button>
            <p role="status" className="mt-2 text-[14px] font-semibold text-ink">
              {said}
            </p>
            <p className="mt-3 text-[13.5px]">Leave out names and anything private. These are sent to Ava when she writes.</p>
          </form>
        )}
        <div>
          {words.length ? (
            <ul className="divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
              {words.map((w) => (
                <li key={w.id} className="flex items-start justify-between gap-4 py-3">
                  <span className="font-serif text-[1.35rem] font-medium italic leading-snug text-ink">{w.text}</span>
                  {canEdit && (
                    <button type="button" disabled={busy} onClick={() => send(() => dropOwnWordAction(w.id))} aria-label={`Take off: ${w.text}`} className="min-h-9 shrink-0 cursor-pointer text-[13px] font-semibold text-ink underline underline-offset-4">
                      Take off
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-[22px] bg-peachcream p-5 text-[15px] text-ink sm:p-6">
              <strong>Not sure where to start?</strong>
              <ul className="mt-2 space-y-2">
                {WORD_PROMPTS.map((p) => (
                  <li key={p}>{p}.</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Paste a caption, see what gives it away. */
export function ReadIt() {
  const [text, setText] = useState("");
  const notes = useMemo(() => humanNotes(text), [text]);
  const enough = text.trim().split(/\s+/).filter(Boolean).length >= 8;
  return (
    <section aria-labelledby="read-title" className="rounded-[28px] bg-shell p-6 sm:p-9">
      <h2 id="read-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
        Does it sound like <em>you</em>?
      </h2>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <label className="block text-[14.5px] font-semibold text-ink">
          Paste a caption
          <textarea className="textarea mt-1" rows={8} value={text} onChange={(e) => setText(e.target.value)} />
          <span className="mt-1 block text-[13px] font-normal text-charcoal">It&apos;s read here on your computer. It isn&apos;t saved or sent.</span>
        </label>
        <div aria-live="polite" className="text-[15px]">
          {!enough ? (
            <p>Whatever gives it away will show up here, with something to try instead.</p>
          ) : notes.length === 0 ? (
            <p className="font-serif text-[1.6rem] font-medium leading-snug text-ink">Nothing gives it away. Read it out loud once, then post it.</p>
          ) : (
            <ul className="space-y-4">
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
    </section>
  );
}
