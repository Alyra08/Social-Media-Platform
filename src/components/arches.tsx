import type { ReactNode } from "react";

/** Brand guide shapes (owner, 27 Dec 2026): each core colour beside its own light tint, in nested arches. */

/** Outside in: each ring of the welcome arch. */
const RINGS = ["bg-signal", "bg-hot", "bg-rose", "bg-blush", "bg-gold"];

/** The rainbow arch around a page's welcome. The child supplies the innermost arch. */
export function RainbowArch({ children }: { children: ReactNode }) {
  return RINGS.reduceRight<ReactNode>(
    (inside, colour) => (
      <div key={colour} className={`rounded-t-full px-[2.6%] pt-[2.6%] sm:px-[3.4%] sm:pt-[3.4%] ${colour}`}>
        {inside}
      </div>
    ),
    children,
  );
}

/** The brand pillars, each with its own colour inside its light tint, at half strength. */
const PILLARS = [
  { name: "Strong", line: "We take a stand and hold it.", solid: "bg-signal", light: "bg-redmist/50" },
  { name: "Empowering", line: "Tools and permission, not lectures.", solid: "bg-gold", light: "bg-peachcream/50" },
  { name: "Progressive", line: "Forward on pay, health, work and equality.", solid: "bg-tangerine", light: "bg-peach/50" },
  { name: "Supportive", line: "Nobody does this alone.", solid: "bg-rose", light: "bg-candy/50" },
  { name: "Intelligent", line: "Substance over slogans.", solid: "bg-blush", light: "bg-shell/50" },
  { name: "Fierce", line: "Bold, a little sassy, always kind.", solid: "bg-hot", light: "bg-rosemist/50" },
];

/** What the brand stands for: six arches, three in a row at every width (owner request). */
export function Pillars() {
  return (
    <section aria-labelledby="stand-for">
      <h2 id="stand-for" className="text-center text-[2.4rem] sm:text-[3.2rem]">
        What we <em>stand for</em>.
      </h2>
      <ul className="mt-12 grid grid-cols-3 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:gap-x-10">
        {PILLARS.map((p) => (
          <li key={p.name}>
            <div aria-hidden className={`flex h-14 items-end justify-center rounded-t-full sm:h-28 lg:h-32 ${p.light}`}>
              <div className={`h-[62%] w-[52%] rounded-t-full ${p.solid}`} />
            </div>
            <h3 className="mt-4 text-[1.02rem] sm:mt-5 sm:text-[1.9rem]">{p.name}</h3>
            <p className="mt-1 text-[14px] sm:text-[16px]">{p.line}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
