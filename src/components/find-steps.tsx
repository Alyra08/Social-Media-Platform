import { FIND_STEPS, findChecks } from "@/lib/findable";

/** The three steps, explained once with an example. */
export function FindSteps() {
  return (
    <ol className="grid gap-x-10 gap-y-8 md:grid-cols-3">
      {FIND_STEPS.map((s, i) => (
        <li key={s.id} className="border-t border-[rgb(188_0_7/0.2)] pt-4">
          <p className="label text-deepred">
            {i + 1} · {s.where}
          </p>
          <h3 className="mt-2">{s.name}</h3>
          <p className="mt-2 text-[14.5px] leading-relaxed">{s.what}</p>
          <p className="mt-3 font-serif text-[1.2rem] italic leading-snug text-deepred">{s.example}</p>
        </li>
      ))}
    </ol>
  );
}

/** The same three steps, checked against one post. */
export function FindChecks({ post }: { post: Parameters<typeof findChecks>[0] }) {
  return (
    <ul className="space-y-2 text-[13.5px] leading-snug">
      {findChecks(post).map((c) => (
        <li key={c.id} className="flex gap-2.5">
          <span aria-hidden className={`mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${c.ok ? "bg-signal text-white" : "border border-hot bg-white"}`}>
            {c.ok ? "✓" : ""}
          </span>
          <span>
            <span className="font-bold text-ink">{c.label}</span>
            <span className="sr-only">{c.ok ? " (done)" : " (to do)"}</span>
            {!c.ok && <span className="block">{c.tip}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
