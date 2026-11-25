"use client";

/**
 * The one search style used across the platform: a soft white pill, a white circle with the search icon on the
 * left (it is also the submit button), the field, and an optional options icon on the right that opens Quick find.
 * `asForm={false}` renders it inside an existing form (for example a filter bar) instead of as its own form.
 */

export const searchPillCls =
  "flex w-full items-center gap-2 rounded-full bg-white/80 p-1.5 pr-2 text-left ring-1 ring-inset ring-[rgb(158_9_98/0.14)] backdrop-blur-sm transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-ink";

export function SearchIconCircle({ as = "span" }: { as?: "span" | "button" }) {
  const cls = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ink ring-1 ring-inset ring-[rgb(158_9_98/0.1)]";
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
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink hover:bg-blush"
      aria-label="Search options and shortcuts (Ctrl+K)"
      title="Search options and shortcuts (Ctrl+K)"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden>
        <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </svg>
    </button>
  );
}

export function SearchPill({
  id,
  label,
  placeholder,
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
      <input id={id} name={name} type="search" defaultValue={defaultValue} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent py-2 text-[15.5px] text-ink outline-none placeholder:text-charcoal [&::-webkit-search-cancel-button]:hidden" />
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
