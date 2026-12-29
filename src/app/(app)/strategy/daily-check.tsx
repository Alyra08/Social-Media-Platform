import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { AREAS, keyPoints, STRENGTH_LABEL, strength, VERDICT_LABEL, type Check } from "@/lib/alignment-start";
import type { FindingStatus } from "@/lib/alignment";
import { runJobNow } from "../actions";
import { findingStatusAction } from "./actions";

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Each day's comparison of the plan with credible sources: what holds up, what to change and what's missing. */
export function DailyCheck({ checks, status, canEdit, canRun }: { checks: Check[]; status: Record<string, FindingStatus>; canEdit: boolean; canRun: boolean }) {
  const [latest, ...earlier] = checks;
  const points = keyPoints(latest, Object.keys(status).filter((id) => status[id] === "dismissed"));
  return (
    <section id="today" aria-labelledby="today-title" className="scroll-mt-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="label text-deepred">Checked {day(latest.day)}</p>
          <h2 id="today-title" className="mt-2 text-[2rem] text-ink sm:text-[2.5rem]">
            What women <em>want</em>
          </h2>
          <p className="mt-2 text-[15.5px]">{latest.summary}</p>
          <p className="mt-2 text-[13.5px]">
            Every day your plan and posts are checked against the web: what women are saying, what&apos;s trending, and how search and each platform are ranking
            things. New drafts follow what it finds. Posts you&apos;ve already seen never change without you.
          </p>
        </div>
        {canRun && (
          <form action={runJobNow}>
            <input type="hidden" name="job" value="alignment:daily" />
            <button className="btn btn-primary whitespace-nowrap">Check again</button>
          </form>
        )}
      </div>
      {points.length > 0 && (
        <div className="mb-10 rounded-[22px] border border-[rgb(235_65_123/0.2)] bg-white p-7 sm:p-8">
          <h3 className="text-[1.5rem]">What you need to know</h3>
          <ul className="mt-4 max-w-3xl space-y-3">
            {points.map((p) => (
              <li key={p.about} className="flex gap-3.5 text-[15.5px] leading-snug text-ink">
                <span aria-hidden className="mt-[7px] h-[7px] w-[7px] shrink-0 rounded-full bg-hot" />
                {p.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      {AREAS.map((area) => {
        const findings = latest.findings.filter((f) => f.area === area);
        return findings.length ? (
          <details key={area} className="group border-b border-[rgb(188_0_7/0.2)] first-of-type:border-t">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-5 py-4 [&::-webkit-details-marker]:hidden">
              <span className="flex-1 font-serif text-[1.4rem] font-medium leading-tight text-ink">{area === "women" ? "What matters to her" : "How she finds you"}</span>
              <span className="text-[13.5px]">
                {findings.length} {findings.length === 1 ? "finding" : "findings"}, with sources
              </span>
              <span aria-hidden className="text-deepred transition-transform group-open:rotate-180">
                <Chevron to="down" />
              </span>
            </summary>
            <ul className="grid pb-8 gap-4 lg:grid-cols-2">
              {findings.map((f) => {
                const s = status[f.id];
                return (
                  <li key={f.id} className="card flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="pill">{VERDICT_LABEL[f.verdict]}</span>
                      {s && <span className="pill">{s === "done" ? "Done" : "Not for us"}</span>}
                    </div>
                    <h4 className="font-serif text-[1.35rem] font-medium leading-snug text-ink">{f.topic}</h4>
                    <p className="text-[14.5px]">{f.found}</p>
                    <p className="rounded-[10px] bg-shell px-4 py-3 text-[14.5px] text-ink">{f.change}</p>
                    <p className="text-[12.5px]">
                      {STRENGTH_LABEL[strength(f.sources)]}:{" "}
                      {f.sources.map((x, i) => (
                        <span key={x.url}>
                          {i > 0 && ", "}
                          <a href={x.url} target="_blank" rel="noreferrer">
                            {x.title}
                          </a>
                        </span>
                      ))}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                      {f.link && !s && (
                        <Link href={f.link.href} className="btn btn-primary whitespace-nowrap font-medium!">
                          {f.link.label} <Chevron />
                        </Link>
                      )}
                      {canEdit &&
                        (s ? (
                          <form action={findingStatusAction.bind(null, f.id, null)}>
                            <button className="btn">Undo</button>
                          </form>
                        ) : (
                          <>
                            {f.verdict !== "on-track" && (
                              <form action={findingStatusAction.bind(null, f.id, "done")}>
                                <button className="btn border-blush! bg-blush! font-medium! text-deepred! hover:border-signal! hover:bg-signal! hover:text-white!">
                                  <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M3.5 8.5l3 3 6-7" />
                                  </svg>
                                  Done
                                </button>
                              </form>
                            )}
                            <form action={findingStatusAction.bind(null, f.id, "dismissed")}>
                              <button className="btn font-medium!">Not for us</button>
                            </form>
                          </>
                        ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </details>
        ) : null;
      })}
      {earlier.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-[14.5px] font-semibold text-deepred">Earlier checks</summary>
          <ul className="mt-3 space-y-3 text-[14.5px]">
            {earlier.map((c) => (
              <li key={c.day}>
                <strong>{day(c.day)}.</strong> {c.summary}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
