import { Chevron } from "./chevron";
import { Icon } from "@/app/(app)/overview-ui";
import Link from "next/link";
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

/** The brand pillars, each with its own colour inside the same colour at 20%. */
const PILLARS = [
  { name: "Strong", line: "We take a stand and hold it.", solid: "bg-signal", light: "bg-redmist" },
  { name: "Empowering", line: "Tools and permission, not lectures.", solid: "bg-gold", light: "bg-peachcream" },
  { name: "Progressive", line: "Forward on pay, health, work and equality.", solid: "bg-tangerine", light: "bg-peach" },
  { name: "Supportive", line: "Nobody does this alone.", solid: "bg-rose", light: "bg-candy" },
  { name: "Intelligent", line: "Substance over slogans.", solid: "bg-blush", light: "bg-shell" },
  { name: "Fierce", line: "Bold, a little sassy, always kind.", solid: "bg-hot", light: "bg-rosemist" },
];

/** What the brand stands for: six arches, three in a row at every width (owner request). */
export function Pillars() {
  return (
    <section aria-labelledby="stand-for">
      <h2 id="stand-for" className="text-center text-[2.4rem] sm:text-[3.2rem]">
        What we <em>stand for</em>
      </h2>
      <ul className="mt-12 grid grid-cols-3 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:gap-x-10">
        {PILLARS.map((p) => (
          <li key={p.name}>
            <div aria-hidden className={`flex h-14 items-end justify-center rounded-t-full sm:h-28 lg:h-32 ${p.light}`}>
              <div className={`arch-grow h-[62%] w-[52%] rounded-t-full ${p.solid}`} />
            </div>
            <h3 className="mt-4 text-[1.02rem] sm:mt-5 sm:text-[1.9rem]">{p.name}</h3>
            <p className="mt-1 text-[14px] sm:text-[16px]">{p.line}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Outside in: what each arch looks like before and after that step is set up. */
const STEPS = [
  { off: "bg-rosemist", on: "bg-tangerine" },
  { off: "bg-white", on: "bg-rose" },
  { off: "bg-blush", on: "bg-hot" },
  { off: "bg-white", on: "bg-signal" },
];
/** Each step keeps one brand colour and an icon. */
const SETUP_LOOK: Record<string, { icon: string; tone: string }> = {
  Email: { icon: "mail", tone: "bg-shell text-deepred" },
  Canva: { icon: "palette", tone: "bg-redmist text-deepred" },
  "Social account": { icon: "chat", tone: "bg-blush text-deepred" },
};
const WORDS = ["None", "One", "Two", "Three", "Four"];

/** Set-up as nested arches that fill from the middle outwards, one for each of the four steps (owner's choice, 28 Dec 2026). */
export function SetupArches({ steps }: { steps: { label: string; short: string; on: boolean; href: string }[] }) {
  const done = steps.filter((s) => s.on).length;
  const arch = STEPS.reduceRight<ReactNode>((inside, tone, i) => {
    const filled = STEPS.length - i <= done;
    const inner = i === STEPS.length - 1;
    return (
      <div className={`rounded-t-full ${filled ? tone.on : tone.off} ${inner ? "aspect-[2/1]" : "px-[11.5%] pt-[11.5%]"}`}>{inside}</div>
    );
  }, null);
  return (
    <div className="rounded-[24px] bg-shell px-5 py-6 text-center sm:px-6">
      <p className="label text-deepred">Set-up</p>
      <div aria-hidden className="mx-auto mt-5 max-w-[13.5rem]">
        {arch}
      </div>
      <h2 className="mt-4 text-[1.75rem] font-medium text-ink">
        {WORDS[done]} of <em className="text-deepred">four on</em>
      </h2>
      <ul className="mt-5 space-y-2 text-left">
        {steps.map((s) =>
          s.on ? (
            <li key={s.label} className="sr-only">
              {s.label} is on
            </li>
          ) : (
            <li key={s.label}>
              <Link href={s.href} aria-label={`Set up: ${s.label}`} className="group flex min-h-12 items-center gap-3 rounded-[14px] bg-white px-3 text-[14px] font-semibold text-ink no-underline transition-colors hover:bg-signal hover:text-white">
                <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${SETUP_LOOK[s.short]?.tone ?? "bg-blush text-deepred"}`}>
                  <Icon name={SETUP_LOOK[s.short]?.icon ?? "plug"} className="h-[18px] w-[18px]" />
                </span>
                {s.short}
                <span aria-hidden className="ml-auto text-deepred transition-transform group-hover:translate-x-1 group-hover:text-white">
                  <Chevron />
                </span>
              </Link>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
