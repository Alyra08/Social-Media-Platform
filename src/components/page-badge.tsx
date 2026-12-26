"use client";
import { usePathname } from "next/navigation";
import { Icon } from "@/app/(app)/overview-ui";
import { NAV_GROUPS, RAIL_ICON } from "./nav";
import { STAGE_TONE } from "./stage-tone";

/** The round badge beside a page title, in the colour of the stage the page belongs to (the same badge as the Overview's stages). */
export function PageBadge() {
  const path = usePathname();
  // The longest match wins, so a page inside a section keeps that section's icon.
  const match = NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ href: i.href, stage: g.title })))
    .filter((i) => i.href !== "/" && (path === i.href || path.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const tone = STAGE_TONE[match?.stage ?? ""] ?? STAGE_TONE.Find;
  return (
    <span aria-hidden className={`hidden h-14 w-14 shrink-0 items-center justify-center rounded-full sm:flex ${tone.solid} ${tone.icon}`}>
      <Icon name={RAIL_ICON[match?.href ?? ""] ?? "spark"} className="h-6 w-6" />
    </span>
  );
}
