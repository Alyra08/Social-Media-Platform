"use client";
import { useState } from "react";
import { LINE_GROUPS } from "@/lib/first-lines";

const TINTS = ["bg-shell", "bg-peachcream", "bg-peach", "bg-candy", "bg-rosemist"];

/** Forty first lines, by the way each one opens. Choosing one starts an outline in the writing desk above. */
export function LineBank() {
  const [at, setAt] = useState(0);
  const g = LINE_GROUPS[at];
  return (
    <section id="lines" aria-labelledby="lines-title" className="scroll-mt-6">
      <h2 id="lines-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
        Forty lines <em>to borrow</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15.5px]">For when you know the feeling and not the words. Choose one and it opens in your writing desk, ready to finish.</p>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="What kind of line?">
        {LINE_GROUPS.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`min-h-11 cursor-pointer rounded-[14px] px-4 text-[14px] font-semibold ring-1 ring-inset ${i === at ? "bg-signal text-white ring-signal" : "bg-white text-ink ring-blush hover:bg-shell"}`}>
            {x.name}
          </button>
        ))}
      </div>
      <div className={`mt-5 rounded-[22px] p-6 sm:p-8 ${TINTS[at]}`}>
        <div className="grid gap-x-10 gap-y-2 text-[14.5px] text-ink md:grid-cols-2">
          <p>
            <strong>Use it when.</strong> {g.when}
          </p>
          <p>
            <strong>Take care.</strong> {g.care}
          </p>
        </div>
        <ul className="mt-5 grid gap-x-10 md:grid-cols-2">
          {g.lines.map((l) => (
            <li key={l} className="flex items-start justify-between gap-5 border-t border-[rgb(188_0_7/0.2)] py-4">
              <span className="font-serif text-[1.3rem] font-medium leading-snug text-ink">{l}</span>
              <button type="button" className="btn shrink-0" aria-label={`Write from: ${l}`} onClick={() => window.dispatchEvent(new CustomEvent("sbf:write-line", { detail: { line: l, ending: g.ending, format: g.format } }))}>
                Write it
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
