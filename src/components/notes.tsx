import { Chevron } from "@/components/chevron";
import type { Note } from "@/lib/reels";

/** What's working in a piece of writing, and what to change. What to change comes first. */
export function Notes({ notes }: { notes: Note[] }) {
  return (
    <ul className="space-y-2 text-[14.5px] leading-snug">
      {[...notes].sort((a, b) => Number(a.ok) - Number(b.ok)).map((n) => (
        <li key={n.text} className={`flex gap-2.5 ${n.ok ? "" : "font-bold text-ink"}`}>
          <span aria-hidden className={`mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${n.ok ? "bg-peachcream text-ink" : "bg-signal text-white"}`}>
            {n.ok ? "✓" : <Chevron />}
          </span>
          <span>
            <span className="sr-only">{n.ok ? "Good: " : "To change: "}</span>
            {n.text}
          </span>
        </li>
      ))}
    </ul>
  );
}
