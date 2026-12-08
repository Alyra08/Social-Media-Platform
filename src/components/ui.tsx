import Link from "next/link";
import type { ReactNode } from "react";

export function Stripe({ className = "" }: { className?: string }) {
  return (
    <div className={`stripe ${className}`} aria-hidden>
      <span className="bg-signal" />
      <span className="bg-hot" />
      <span className="bg-tangerine" />
      <span className="bg-shell" />
    </div>
  );
}

/**
 * Logo slot, left blank on purpose until the real logo file is supplied.
 * Keeps the brand name for screen readers so links stay labelled.
 */
export function Wordmark({ small = false }: { small?: boolean }) {
  return (
    <span className={`block ${small ? "h-6" : "h-2"}`}>
      <span className="sr-only">Simply Being Female</span>
    </span>
  );
}

/**
 * The owner's confetti photograph as a page backdrop: confetti across the top, feathered into the
 * page at the bottom, with a flat white veil so Deep Ink type on it reads at 10:1.
 */
export function ConfettiBackdrop({ fade = "58%", strip = false }: { fade?: string; strip?: boolean }) {
  const mask = `linear-gradient(to bottom, #000 ${fade}, transparent 100%)`;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/overview-hero-2400.jpg"
        srcSet="/images/overview-hero-1200.webp 1200w, /images/overview-hero-2400.webp 2400w"
        sizes="(max-width: 1024px) 100vw, 1200px"
        alt=""
        aria-hidden
        className={`absolute inset-x-0 top-0 -z-10 w-full object-cover object-top ${strip ? "h-[150px] sm:h-[190px]" : "h-full"}`}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      />
      {!strip && <div aria-hidden className="absolute inset-0 -z-10 bg-white/35" />}
    </>
  );
}

/**
 * Page header on every studio page: content first. A short label with the brand stripe, the Deep Ink serif
 * title, an optional one-line description and the page actions on the right. The confetti photograph is kept
 * for the Overview welcome, so working pages open straight onto the work.
 */
export function PageHeader({ eyebrow, title, emphasis, description, children }: { eyebrow?: string; title: string; emphasis?: string; description?: ReactNode; children?: ReactNode }) {
  const parts = emphasis && title.includes(emphasis) ? title.split(emphasis) : null;
  return (
    <header className="mb-8 pt-1">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-3xl">
          {eyebrow && (
            <p className="label mb-3 flex items-center gap-3 text-deepred">
              <span aria-hidden className="flex h-[3px] w-10 overflow-hidden rounded-full">
                <span className="flex-1 bg-signal" />
                <span className="flex-1 bg-hot" />
                <span className="flex-1 bg-tangerine" />
              </span>
              {eyebrow}
            </p>
          )}
          <h1 className="text-[2.5rem] font-medium leading-[1.02] text-ink sm:text-[3.1rem]">
            {parts ? (
              <>
                {parts[0]}
                <em className="text-deepred">{emphasis}</em>
                {parts[1]}
              </>
            ) : (
              title
            )}
          </h1>
          {description && <p className="mt-3 text-[15px] leading-relaxed">{description}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Awaiting news approval", cls: "pill" },
  approved: { label: "Editorial approved", cls: "pill-ok pill" },
  denied: { label: "Denied", cls: "pill" },
  saved: { label: "Saved for later", cls: "pill" },
  more_research: { label: "Researching", cls: "pill" },
  awaiting_content: { label: "Awaiting content approval", cls: "pill-red pill" },
  revision_requested: { label: "Revision requested", cls: "pill" },
  awaiting_design: { label: "Awaiting design approval", cls: "pill-red pill" },
  approved_for_publishing: { label: "Approved for publishing", cls: "pill-ok pill" },
  scheduled: { label: "Scheduled", cls: "pill-ink pill" },
  publishing: { label: "Publishing", cls: "pill-ink pill" },
  manual_required: { label: "Manual publish needed", cls: "pill-red pill" },
  published: { label: "✓ Published", cls: "pill-ok pill" },
  failed: { label: "Publishing failed", cls: "pill-red pill" },
  archived: { label: "Archived", cls: "pill" },
  proposed: { label: "Proposed", cls: "pill" },
  changes_requested: { label: "Changes requested", cls: "pill" },
  superseded: { label: "Superseded", cls: "pill" },
};

export function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status.replace(/_/g, " "), cls: "pill" };
  return <span className={s.cls}>{s.label}</span>;
}

/** Kind empty state: the brand arch and a heart, a clear title, and what to do next. */
export function Empty({ title, children, action, compact }: { title: string; children?: ReactNode; action?: { href: string; label: string }; compact?: boolean }) {
  // Compact: one quiet line, for a section on a page that has several (so empty sections don't stack big boxes).
  if (compact)
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] border border-dashed border-[rgb(158_9_98/0.22)] bg-white px-5 py-4 text-[14.5px]">
        <span className="text-ink">{title}</span>
        {children}
        {action && (
          <Link href={action.href} className="ml-auto text-[13.5px] font-bold">
            {action.label} →
          </Link>
        )}
      </div>
    );
  return (
    <div className="flex flex-col items-center rounded-[22px] border border-dashed border-[rgb(158_9_98/0.22)] bg-white px-6 py-12 text-center">
      <span aria-hidden className="relative mb-5 flex h-16 w-12 items-end justify-center rounded-t-full bg-shell ring-1 ring-inset ring-[rgb(158_9_98/0.1)]">
        <svg viewBox="-12 -8 24 24" className="mb-3 h-6 w-6">
          <path d="M0 6C-8-6-22 4 0 20 22 4 8-6 0 6z" transform="scale(0.55)" fill="var(--color-signal)" />
        </svg>
      </span>
      <p className="font-serif text-[1.6rem] font-medium leading-tight text-ink">{title}</p>
      {children && <div className="mt-2 max-w-md text-[14.5px] leading-relaxed">{children}</div>}
      {action && (
        <Link href={action.href} className="btn btn-sm mt-5">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function DemoBadge() {
  return <span className="pill" title="Sample content from demo mode. Not real research.">Sample</span>;
}

export function Stat({ label, value, href, note }: { label: string; value: ReactNode; href?: string; note?: string }) {
  const body = (
    <div className="card h-full">
      <p className="label text-deepred">{label}</p>
      <p className="kpi mt-2">{value}</p>
      {note && <p className="mt-1 text-sm">{note}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="no-underline">
      {body}
    </Link>
  ) : (
    body
  );
}

export const PLATFORM_LABEL: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  threads: "Threads",
  x: "X",
  bluesky: "Bluesky",
  youtube: "YouTube",
  newsletter: "Sunday note",
  community: "Community",
  sandbox: "Sandbox",
};
