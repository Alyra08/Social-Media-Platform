import { ROUTINE, TOGETHER, WHERE_SHE_IS } from "@/lib/listening";
import { COMMENTS, FIRST_MESSAGES, REPLY_ORDER, TALKING_LIMITS } from "@/lib/talking";

/** What to say, and who to answer first. Folded away so the conversations stay the main thing on the page. */
export function Talking() {
  return (
    <section id="talking" aria-labelledby="talking-title" className="mt-16 scroll-mt-6">
      <h2 id="talking-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
        When you don&apos;t know <em>what to say</em>.
      </h2>
      <p className="mt-2 max-w-2xl text-[15.5px]">{TALKING_LIMITS}</p>
      <div className="mt-5 border-t border-[rgb(188_0_7/0.2)]">
        <Fold title="Who to answer first" open>
          <ol className="grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
            {REPLY_ORDER.map((r, i) => (
              <li key={r.name} className="text-[14.5px] leading-relaxed">
                <strong className="block text-[15.5px] text-ink">
                  {i + 1}. {r.name}
                </strong>
                {r.what}
              </li>
            ))}
          </ol>
        </Fold>
        <Fold title="Fifteen minutes a day">
          <ol className="grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
            {ROUTINE.map((r) => (
              <li key={r.name} className="text-[14.5px] leading-relaxed">
                <span className="block font-bold text-deepred lining-nums">{r.minutes} minutes</span>
                <strong className="block text-[15.5px] text-ink">{r.name}</strong>
                {r.what}
              </li>
            ))}
          </ol>
          <h3 className="mb-3 mt-8 text-[1.2rem]">Where she already spends time</h3>
          <ul className="grid gap-x-10 gap-y-2 text-[14.5px] sm:grid-cols-2">
            {WHERE_SHE_IS.map((w) => (
              <li key={w} className="flex gap-2">
                <span aria-hidden className="text-signal">✦</span>
                {w}
              </li>
            ))}
          </ul>
        </Fold>
        <Fold title="On somebody else's post">
          <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
            {COMMENTS.map((c) => (
              <li key={c.when} className="text-[14.5px] leading-relaxed">
                <strong className="block text-[15.5px] text-ink">{c.when}</strong>
                {c.say}
                <span className="mt-2 block font-serif text-[1.2rem] leading-snug text-ink">{c.example}</span>
              </li>
            ))}
          </ul>
        </Fold>
        <Fold title="The first private message">
          <ul className="grid gap-x-10 gap-y-6 lg:grid-cols-3">
            {FIRST_MESSAGES.map((m) => (
              <li key={m.name} className="text-[14.5px] leading-relaxed">
                <strong className="block text-[15.5px] text-ink">{m.name}</strong>
                <span className="mt-1 block">{m.text}</span>
              </li>
            ))}
          </ul>
        </Fold>
        <Fold title="Making something with another woman">
          <p className="mb-5 max-w-2xl text-[14.5px]">Both names go on it, and both of you agree to the final cut.</p>
          <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {TOGETHER.map((t) => (
              <li key={t.name} className="text-[14.5px] leading-relaxed">
                <strong className="block text-[15.5px] text-ink">{t.name}</strong>
                {t.what} {t.who}
                <span className="mt-2 block font-serif text-[1.2rem] leading-snug text-ink">{t.ask}</span>
              </li>
            ))}
          </ul>
        </Fold>
      </div>
    </section>
  );
}

function Fold({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-[rgb(188_0_7/0.2)]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-serif text-[1.4rem] font-medium text-ink hover:text-deepred [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-[1.5rem] font-light leading-none text-deepred transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pb-8 pt-2">{children}</div>
    </details>
  );
}
