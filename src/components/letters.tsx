/** Letters to copy, folded away under their subject lines. Used for new readers and for circles. */
export function Letters({ letters }: { letters: { when: string; subject: string; body: string }[] }) {
  return (
    <div className="mt-4 border-t border-[rgb(188_0_7/0.2)]">
      {letters.map((l) => (
        <details key={l.when} className="group border-b border-[rgb(188_0_7/0.2)]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-[14px]">{l.when}</span>
              <span className="block font-serif text-[1.4rem] font-medium leading-snug text-ink group-hover:text-deepred">{l.subject}</span>
            </span>
            <span aria-hidden className="text-[1.5rem] font-light leading-none text-deepred transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="max-w-2xl select-text whitespace-pre-line pb-8 pt-2 text-[15px] leading-relaxed">{l.body}</p>
        </details>
      ))}
    </div>
  );
}
