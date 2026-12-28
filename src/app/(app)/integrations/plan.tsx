import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { PlatformMark } from "@/components/ui";
import { LEAVE_FOR_NOW, PLAN_CHECKED, plugPlan } from "@/lib/plug-plan";

export type PlugState = "linked" | "ready" | "todo";
const SAY: Record<PlugState, string> = { linked: "Linked", ready: "Keys in, ready to connect", todo: "Not linked yet" };

/** What to plug in, in what order, and what already works without it. */
export function PlugPlan({ states, hosted }: { states: Record<string, PlugState>; hosted: boolean }) {
  return (
    <div className="space-y-12">
      {!hosted && (
        <div className="blend rounded-[28px] p-5 sm:p-7">
          <h2 className="text-[1.8rem] font-medium leading-tight text-ink">You can start before anything is linked</h2>
          <p className="mt-2 max-w-3xl text-[15px]">
            The studio runs on your computer, so some networks can&apos;t reach it to collect a picture yet. Opening your accounts and posting by hand comes first. Automatic posting to the ones marked <strong className="text-ink">needs a web address</strong> comes after the studio has a secure public address.
          </p>
        </div>
      )}
      {plugPlan().map((stage) => (
        <section key={stage.title} aria-labelledby={`stage-${stage.items[0].key}`}>
          <h2 id={`stage-${stage.items[0].key}`} className="text-[2rem] text-ink sm:text-[2.4rem]">
            {stage.title}
          </h2>
          <p className="mt-2 max-w-3xl text-[15px]">{stage.text}</p>
          <ol className="mt-5 grid items-start gap-4 lg:grid-cols-2">
            {stage.items.map((p) => {
              const state = states[p.key];
              return (
                <li key={p.key} id={`plan-${p.key}`} className={`scroll-mt-6 rounded-[22px] p-5 sm:p-6 ${stage.tint}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {p.adapter && <PlatformMark platform={p.adapter} />}
                    <h3 className="text-[1.6rem] font-medium leading-tight text-ink">{p.name}</h3>
                    {state && <span className="rounded-[8px] bg-white px-2.5 py-0.5 text-[12.5px] font-semibold text-ink">{SAY[state]}</span>}
                    {p.hosted && !hosted && <span className="rounded-[8px] bg-white px-2.5 py-0.5 text-[12.5px] font-semibold text-pinkdeep">Needs a web address</span>}
                  </div>
                  <p className="mt-2 text-[15px] text-ink">{p.why}</p>
                  <p className="mt-2 text-[14.5px]">
                    <strong className="text-ink">Until then.</strong> {p.now}
                  </p>
                  <details className="group mt-3">
                    <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1.5 text-[14.5px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      The steps <Chevron className="transition-transform group-open:rotate-90" />
                    </summary>
                    <ol className="mt-1 list-decimal space-y-2 pl-5 text-[14.5px] leading-snug">
                      {p.steps.map((s) => (
                        <li key={s} className="[overflow-wrap:anywhere]">
                          {s}
                        </li>
                      ))}
                    </ol>
                  </details>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <a href={p.start.href} target="_blank" rel="noreferrer noopener" className="btn btn-primary btn-sm no-underline">
                      {p.start.label} <Chevron newTab />
                    </a>
                    {state === "todo" && (
                      <Link href="/settings#keys" className="btn btn-sm no-underline">
                        Paste my keys
                      </Link>
                    )}
                    {state === "ready" && (
                      <a href="#connect" className="btn btn-sm no-underline">
                        Connect it
                      </a>
                    )}
                    {p.source && (
                      <a href={p.source.href} target="_blank" rel="noreferrer noopener" className="text-[13.5px] font-semibold text-ink underline underline-offset-4">
                        {p.source.label}
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <section aria-labelledby="leave-title" className="rounded-[22px] p-5 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] sm:p-6">
        <h2 id="leave-title" className="text-[1.8rem] font-medium text-ink">
          Leave these for now
        </h2>
        <ul className="mt-3 grid gap-4 text-[14.5px] md:grid-cols-3">
          {LEAVE_FOR_NOW.map((l) => (
            <li key={l.name}>
              <strong className="text-ink">{l.name}.</strong> {l.why}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px]">Each network&apos;s own rules were read on {PLAN_CHECKED}. They change, so follow what the network shows you if it differs.</p>
      </section>
    </div>
  );
}
