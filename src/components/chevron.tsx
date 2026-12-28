const TURN = { right: "", down: "rotate-90", left: "rotate-180", up: "-rotate-90" } as const;

/** The one arrow used across the studio: a thin, round-ended chevron (owner's choice, 28 Dec 2026). Sized to the text beside it. */
export function Chevron({ to = "right", newTab, className = "" }: { to?: keyof typeof TURN; newTab?: boolean; className?: string }) {
  return (
    <>
      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`chev-${to} inline-block h-[1.2em] w-[1.2em] shrink-0 align-[-0.25em] ${TURN[to]} ${className}`}>
        <path d="m9 5 7 7-7 7" />
      </svg>
      {newTab && <span className="sr-only"> (opens in a new tab)</span>}
    </>
  );
}
