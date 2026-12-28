import { Chevron } from "./chevron";

/** Up or down at a glance (owner request, 28 Dec 2026): Fierce Pink when it's good news, Vermilion when it isn't. The arrow says it without colour. */
export function Trend({ up, good = up, flat, children }: { up: boolean; good?: boolean; flat?: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-[8px] px-2 py-[2px] text-[12px] font-semibold lining-nums tabular-nums ${flat ? "bg-white text-ink ring-1 ring-inset ring-ink/20" : good ? "bg-hot text-white" : "bg-tangerine text-white"}`}>
      {!flat && <Chevron to={up ? "up" : "down"} />}
      <span className="sr-only">{flat ? "No change" : up ? "Up" : "Down"}</span>
      {children}
    </span>
  );
}
