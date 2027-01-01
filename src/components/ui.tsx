import { hasPlatformIcon, PlatformIcon } from "./platform-icon";
import { Chevron } from "@/components/chevron";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageBadge } from "./page-badge";

/** Signature stripe. On a red field the red band would vanish, so it leads with Sunshine there. */
export function Stripe({ className = "", onRed = false }: { className?: string; onRed?: boolean }) {
  return (
    <div className={`stripe ${className}`} aria-hidden>
      <span className={onRed ? "bg-gold" : "bg-signal"} />
      <span className="bg-hot" />
      <span className="bg-rose" />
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
 * The owner's confetti photograph as a page backdrop: the full width of the window, behind the menu, feathered into the
 * page at the bottom. Nothing between it and the page frame may be positioned. The photo is recoloured to the brand palette on a white backdrop, so type below it sits on white.
 */
export function ConfettiBackdrop({ fade = "58%" }: { fade?: string }) {
  const mask = `linear-gradient(to bottom, #000 ${fade}, transparent 100%)`;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-lipstick-2400.jpg"
        srcSet="/images/hero-lipstick-1200.webp 1200w, /images/hero-lipstick-2400.webp 2400w"
        sizes="100vw"
        alt=""
        aria-hidden
        className="confetti-photo absolute inset-x-0 top-0 -z-10 w-full object-cover object-[50%_min(0px,calc((1240px_-_100vw)*0.195))] h-[280px] sm:h-[330px]"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      />
    </>
  );
}

/**
 * Page header on every studio page: content first. A short label with the brand stripe, the Deep Ink serif
 * title, an optional one-line description and the page actions on the right. The confetti
 * photograph above it comes from the studio layout (PageConfetti).
 */
export function PageHeader({ eyebrow, title, emphasis, description, children, aligned }: { aligned?: boolean; eyebrow?: string; title: string; emphasis?: string; description?: ReactNode; children?: ReactNode }) {
  // Main headers carry no closing full stop (owner's rule, 28 Dec 2026).
  title = title.replace(/\.$/, "");
  emphasis = emphasis && !title.includes(emphasis) ? emphasis.replace(/\.$/, "") : emphasis;
  const parts = emphasis && title.includes(emphasis) ? title.split(emphasis) : null;
  return (
    <header className="mb-8 pt-1">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 max-w-3xl items-center gap-5">
          <PageBadge />
          <div className="min-w-0">
          {eyebrow && (
            <p className="label mb-3 text-deepred">{eyebrow}</p>
          )}
          <h1 className="text-[2.3rem] font-medium leading-[1.02] text-balance text-ink sm:text-[3.1rem]">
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
          </div>
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
      {description && <p className={`mt-4 max-w-3xl text-[15px] leading-relaxed text-pretty ${aligned ? "sm:pl-[4.75rem]" : ""}`}>{description}</p>}
    </header>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Awaiting news approval", cls: "pill" },
  approved: { label: "Editorial approved", cls: "pill" },
  denied: { label: "Denied", cls: "pill" },
  saved: { label: "Saved for later", cls: "pill" },
  more_research: { label: "Researching", cls: "pill" },
  awaiting_content: { label: "Awaiting content approval", cls: "pill" },
  revision_requested: { label: "Revision requested", cls: "pill" },
  awaiting_design: { label: "Awaiting design approval", cls: "pill" },
  approved_for_publishing: { label: "Approved for publishing", cls: "pill" },
  scheduled: { label: "Scheduled", cls: "pill" },
  publishing: { label: "Publishing", cls: "pill" },
  manual_required: { label: "Manual publish needed", cls: "pill" },
  published: { label: "✓ Published", cls: "pill" },
  failed: { label: "Publishing failed", cls: "pill-alert pill" },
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] border border-dashed border-[rgb(188_0_7/0.2)] bg-white px-5 py-4 text-[14.5px]">
        <span className="text-ink">{title}</span>
        {children}
        {action && (
          <Link href={action.href} className="btn ml-auto">
            {action.label} <Chevron />
          </Link>
        )}
      </div>
    );
  return (
    <div className="flex flex-col items-center rounded-[22px] border border-dashed border-[rgb(188_0_7/0.2)] bg-white px-6 py-12 text-center">
      <span aria-hidden className="relative mb-5 flex h-16 w-12 items-end justify-center rounded-t-full bg-shell ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">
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

/** A platform shown as its icon, never spelled out (owner request, 28 Dec 2026). The name is there on hover and for screen readers. */
export function PlatformMark({ platform, className = "" }: { platform: string; className?: string }) {
  const name = PLATFORM_LABEL[platform] ?? platform;
  if (!hasPlatformIcon(platform)) return <>{name}</>;
  return (
    <span title={name} className={`inline-block align-[-0.4em] text-deepred ${className}`}>
      <PlatformIcon platform={platform} className="h-[1.65em] w-[1.65em]" />
      <span className="sr-only">{name}</span>
    </span>
  );
}
