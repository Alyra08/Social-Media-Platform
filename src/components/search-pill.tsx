"use client";

/**
 * The one search style used across the platform: a white box with softly squared 14px corners, a white tile with the search icon on the
 * left (it is also the submit button), the field, and an optional options icon on the right that opens Quick find.
 * `asForm={false}` renders it inside an existing form (for example a filter bar) instead of as its own form.
 */

export const searchPillCls =
  "flex w-full items-center gap-2 rounded-[14px] bg-white/80 p-1.5 pr-2 text-left ring-1 ring-inset ring-[rgb(188_0_7/0.2)] backdrop-blur-sm transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-ink";

export function SearchIconCircle({ as = "span" }: { as?: "span" | "button" }) {
  const cls = "flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px] bg-white text-ink ring-1 ring-inset ring-[rgb(188_0_7/0.2)]";
  const icon = (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5 21 21" />
    </svg>
  );
  return as === "button" ? (
    <button type="submit" className={`${cls} transition-colors hover:bg-blush`} aria-label="Search">
      {icon}
    </button>
  ) : (
    <span aria-hidden className={cls}>
      {icon}
    </span>
  );
}

export function OptionsButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("sbf:command"))}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px] text-ink hover:bg-blush"
      aria-label="Search options and shortcuts (Ctrl+K)"
      title="Search options and shortcuts (Ctrl+K)"
    >
      <svg viewBox="0 0 24 24" className="h-[23px] w-[23px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden>
        {/* Slider handles are love hearts (owner request, 27 Dec 2026). */}
        <path d="M3 7h7M20 7h1M3 17h1M14 17h7" />
        <path d="M15 10.3c-5.06 -3.3 -3.74 -6.38 -1.76 -6.38 0.88 0 1.76 0.66 1.76 1.43 0 -0.77 0.88 -1.43 1.76 -1.43 1.98 0 3.3 3.08 -1.76 6.38zM9 20.3c-5.06 -3.3 -3.74 -6.38 -1.76 -6.38 0.88 0 1.76 0.66 1.76 1.43 0 -0.77 0.88 -1.43 1.76 -1.43 1.98 0 3.3 3.08 -1.76 6.38z" fill="currentColor" stroke="none" className="text-deepred" />
      </svg>
    </button>
  );
}

export function SearchPill({
  id,
  label,
  placeholder,
  hint,
  action,
  name = "q",
  defaultValue,
  options = true,
  asForm = true,
  className = "",
  children,
}: {
  id: string;
  label: string;
  placeholder: string;
  /** Styled words in place of the placeholder; they disappear as soon as something is typed. */
  hint?: React.ReactNode;
  action?: string;
  name?: string;
  defaultValue?: string;
  options?: boolean;
  asForm?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const inner = (
    <>
      <SearchIconCircle as="button" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span className="relative flex min-w-0 flex-1">
        <input id={id} name={name} type="search" defaultValue={defaultValue} placeholder={hint ? " " : placeholder} className="peer min-w-0 flex-1 bg-transparent py-2 text-[15.5px] text-ink outline-none placeholder:text-charcoal [&::-webkit-search-cancel-button]:hidden" />
        {hint && (
          <span aria-hidden className="pointer-events-none absolute inset-0 hidden items-center whitespace-nowrap text-charcoal peer-placeholder-shown:flex">
            {hint}
          </span>
        )}
      </span>
      {children}
      {options && <OptionsButton />}
    </>
  );
  return asForm ? (
    <form action={action} role="search" className={`${searchPillCls} ${className}`}>
      {inner}
    </form>
  ) : (
    <div role="search" className={`${searchPillCls} ${className}`}>
      {inner}
    </div>
  );
}
