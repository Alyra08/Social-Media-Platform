"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { listen } from "@/lib/listening";

/** Paste comments, one a line, and see what women keep bringing up in their own words. Runs in the browser only. */
export function Listening() {
  const [text, setText] = useState("");
  const r = useMemo(() => listen(text), [text]);
  return (
    <section id="listening" aria-labelledby="listening-title" className="mt-16 scroll-mt-6">
      <h2 id="listening-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
        What women <em>keep saying</em>.
      </h2>
      <p className="mt-2 max-w-2xl text-[15.5px]">Paste twenty or so comments, one to a line. You&apos;ll see what comes up most, in their words, and a post that answers it.</p>
      <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-2">
        <div>
          <label htmlFor="heard" className="label text-deepred">
            Their comments
          </label>
          <textarea id="heard" className="textarea mt-3 !rounded-[14px]" rows={10} maxLength={40000} value={text} onChange={(e) => setText(e.target.value)} />
          <p className="mt-2 text-[14px]">Nothing here is saved or sent anywhere. Leave names out, and ask before you quote anyone.</p>
        </div>
        <div aria-live="polite">
          {r.read === 0 ? (
            <p className="rounded-[14px] bg-peach px-5 py-6 text-[15px] text-ink">The subjects will appear here, most common first.</p>
          ) : (
            <>
              <ul className="divide-y divide-[rgb(188_0_7/0.2)]">
                {r.heard.map((h) => (
                  <li key={h.theme.id} className="py-4 text-[14.5px] leading-relaxed first:pt-0">
                    <p className="flex items-baseline justify-between gap-4">
                      <strong className="font-serif text-[1.4rem] font-medium leading-snug text-ink">{h.theme.name}</strong>
                      <span className="shrink-0 font-bold text-deepred lining-nums">
                        {h.count} of {r.read}
                      </span>
                    </p>
                    {h.worries.length > 0 && (
                      <p className="mt-1">
                        <strong className="text-ink">She said:</strong> {h.worries.map((w) => `“${w}”`).join(" ")}
                      </p>
                    )}
                    {h.wishes.length > 0 && (
                      <p className="mt-1">
                        <strong className="text-ink">She wants:</strong> {h.wishes.map((w) => `“${w}”`).join(" ")}
                      </p>
                    )}
                    <p className="mt-2">
                      <strong className="text-ink">Answer with:</strong> {h.theme.answer}{" "}
                      <Link href={h.theme.href} className="font-bold">
                        {h.theme.link}
                      </Link>
                    </p>
                  </li>
                ))}
              </ul>
              {r.other > 0 && <p className="mt-4 text-[14px]">{r.other} didn&apos;t fit a subject. Read those yourself.</p>}
              {r.careful > 0 && (
                <p role="note" className="mt-4 rounded-[14px] bg-rosemist px-5 py-4 text-[14.5px] text-ink">
                  <strong>{r.careful} {r.careful === 1 ? "needs" : "need"} your care, not a post.</strong> They may be about safety, health or the law. Answer in private, and point to 1800RESPECT on 1800 737 732, Lifeline on 13 11 14, or 000 in an emergency.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
