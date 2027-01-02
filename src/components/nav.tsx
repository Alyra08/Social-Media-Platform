"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/app/(app)/overview-ui";
import { AvaAvatar } from "./ava";
import { STAGE_TONE, type StageTone } from "./stage-tone";

type Item = { href: string; label: string; badgeKey?: string };

/** Navigation grouped by the same six stages as the Overview, so the studio reads as one flow. */
export const NAV_GROUPS: { title: string; items: Item[] }[] = [
  { title: "", items: [{ href: "/", label: "Overview" }, { href: "/strategy", label: "Strategy" }, { href: "/concepts", label: "Concept Centre" }] },
  {
    title: "Find",
    items: [
      { href: "/news", label: "Daily news", badgeKey: "news" },
      { href: "/editorial", label: "Editorial" },
      { href: "/women", label: "Women to know" },
      { href: "/men", label: "Good men" },
      { href: "/competitors", label: "Competitors" },
      { href: "/resonates", label: "What resonates" },
    ],
  },
  {
    title: "Create",
    items: [
      { href: "/create", label: "Design studio" },
      { href: "/bank", label: "Content bank" },
      { href: "/reels", label: "Reels and Stories" },
      { href: "/series", label: "Signature series" },
      { href: "/podcast", label: "Podcast" },
      { href: "/library", label: "Library" },
      { href: "/ava", label: "Ava, captions" },
      { href: "/content", label: "Content approval", badgeKey: "content" },
      { href: "/design", label: "Design approval", badgeKey: "design" },
      { href: "/website", label: "Website", badgeKey: "website" },
      { href: "/brand", label: "Brand library" },
      { href: "/human", label: "Human touch" },
    ],
  },
  {
    title: "Publish",
    items: [
      { href: "/planner", label: "Planner" },
      { href: "/publishing", label: "Publishing", badgeKey: "publishing" },
      { href: "/profile", label: "Your profile" },
      { href: "/get-published", label: "Get published" },
      { href: "/widen", label: "Widen the circle" },
      { href: "/brand-deals", label: "Brand Deals" },
    ],
  },
  { title: "Community", items: [{ href: "/inbox", label: "Community inbox", badgeKey: "inbox" }] },
  {
    title: "Learn",
    items: [
      { href: "/analytics", label: "Analytics" },
      { href: "/intelligence", label: "Brand intelligence" },
      { href: "/archive", label: "Archive" },
    ],
  },
  {
    title: "Set up",
    items: [
      { href: "/plugins", label: "Plug-ins" },
      { href: "/integrations", label: "Integrations" },
      { href: "/settings", label: "Settings and automation" },
      { href: "/privacy-policy", label: "Privacy policy" },
    ],
  },
];
export const NAV: Item[] = NAV_GROUPS.flatMap((g) => g.items);

export const RAIL_ICON: Record<string, string> = {
  "/": "home",
  "/strategy": "compass",
  "/concepts": "heart",
  "/news": "news",
  "/editorial": "brief",
  "/women": "person",
  "/men": "person",
  "/podcast": "mic",
  "/widen": "circles",
  "/brand-deals": "heart",
  "/series": "heart",
  "/human": "hand",
  "/competitors": "eye",
  "/resonates": "spark",
  "/create": "plus",
  "/bank": "event",
  "/reels": "video",
  "/profile": "person",
  "/library": "grid",
  "/content": "check",
  "/design": "palette",
  "/website": "globe",
  "/brand": "book",
  "/planner": "calendar",
  "/publishing": "send",
  "/get-published": "book",
  "/inbox": "chat",
  "/analytics": "chart",
  "/intelligence": "spark",
  "/archive": "archive",
  "/plugins": "puzzle",
  "/integrations": "plug",
  "/settings": "sliders",
  "/privacy-policy": "shield",
};

/** The first group has no stage, so it takes Lipstick Red for the open page and the Poster Pink tint at rest. */
/** The same colour at 20% around each stage dot. */
const STAGE_RING: Record<string, string> = { Find: "ring-signal/20", Create: "ring-gold/20", Publish: "ring-tangerine/20", Community: "ring-rose/20", Learn: "ring-hot/20", "Set up": "ring-blush/40" };

/** Every menu icon sits on the same pale pink circle (owner request, 28 Dec 2026). The stage dots keep their colours. */
const HOME_TONE: StageTone = { solid: "bg-signal", tint: "bg-shell", icon: "text-white" };

export function Nav({ badges, footer, railFooter }: { badges: Record<string, number>; footer?: React.ReactNode; railFooter?: React.ReactNode }) {
  const path = usePathname();
  const [, setOpen] = useState(false); // kept so closing still works if a menu returns
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      {/* Narrow screens: a slim icon rail beside the page (names show on hover and to screen readers). */}
      <nav aria-label="Main" className="menu menu-rail md:hidden">
        <ul className="flex flex-col items-center gap-1.5">
          {NAV_GROUPS.map((g, gi) => (
            <li key={g.title || "home"} className={`flex w-full flex-col items-center gap-1.5 ${gi > 0 ? "mt-1 border-t border-[rgb(188_0_7/0.2)] pt-2.5" : ""}`}>
              {g.items.map((n) => {
                const on = active(n.href);
                const tone = HOME_TONE;
                const count = n.badgeKey ? badges[n.badgeKey] : 0;
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    title={n.label}
                    aria-label={count ? `${n.label}, ${count}` : n.label}
                    aria-current={on ? "page" : undefined}
                    className={`relative flex h-10 w-10 items-center justify-center rounded-full no-underline transition-colors ${on ? `${tone.solid} ${tone.icon}` : `${tone.tint} text-deepred hover:ring-1 hover:ring-inset hover:ring-deepred`}`}
                  >
                    {n.href === "/ava" ? (
                      <AvaAvatar size="sm" inverted={on} />
                    ) : (
                      <Icon name={RAIL_ICON[n.href] ?? "spark"} className="h-[23px] w-[23px]" />
                    )}
                    {count ? <span className="absolute -right-0.5 -top-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-signal text-[10px] font-bold text-white ring-2 ring-white">{count}</span> : null}
                  </Link>
                );
              })}
            </li>
          ))}
        </ul>
        {railFooter}
      </nav>
      {/* Tablet and up: the full sidebar. */}
      <nav id="sbf-nav" className="menu hidden md:block" aria-label="Main">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("sbf:command"))}
          aria-keyshortcuts="Control+K"
          className="group mb-5 flex h-12 w-full items-center gap-3 rounded-[14px] bg-white p-1.5 pr-3 text-left text-[14px] text-charcoal ring-1 ring-inset ring-[rgb(235_65_123/0.2)] transition-shadow hover:ring-hot"
        >
          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-blush text-deepred transition-colors group-hover:bg-hot group-hover:text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>
          <span className="flex-1">Quick find</span>
          <kbd className="rounded-[8px] bg-shell px-2 py-0.5 font-sans text-[10.5px] font-normal text-deepred">Ctrl K</kbd>
        </button>
        <div className="space-y-5">
          {NAV_GROUPS.map((g) => (
            <div key={g.title || "home"}>
              {g.title && (
                <p className="label mb-1.5 flex items-center gap-2.5 px-3.5 text-[11.5px] text-deepred">
                  {/* A dot in the stage's own colour, matching the Overview. */}
                  <span aria-hidden className={`mx-[3px] h-[11px] w-[11px] shrink-0 rounded-full ring-4 ${STAGE_TONE[g.title]?.solid ?? "bg-signal"} ${STAGE_RING[g.title] ?? "ring-signal/20"}`} />
                  {g.title}
                </p>
              )}
              <ul className="space-y-px">
                {g.items.map((n) => {
                  const on = active(n.href);
                  const tone = HOME_TONE;
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        onClick={() => setOpen(false)}
                        className={`group relative flex min-h-[38px] items-center justify-between gap-2 px-3.5 text-[14px] no-underline transition-colors ${
                          on ? `rounded-[14px] ${tone.tint} font-bold text-ink` : "rounded-[14px] font-medium text-ink hover:bg-shell"
                        }`}
                        aria-current={on ? "page" : undefined}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className={`-ml-1.5 flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${on ? `${tone.solid} ${tone.icon}` : `${tone.tint} text-deepred`}`}>
                            <Icon name={RAIL_ICON[n.href] ?? "spark"} className="h-[19px] w-[19px]" />
                          </span>
                          <span className="truncate">{n.label}</span>
                        </span>
                        {n.badgeKey && badges[n.badgeKey] ? (
                          <span className={`flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11.5px] font-bold tracking-normal text-deepred lining-nums ${on ? "bg-white" : "bg-shell"}`}>{badges[n.badgeKey]}</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        {footer}
      </nav>
    </>
  );
}
