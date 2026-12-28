"use client";
import { usePathname } from "next/navigation";
import { ConfettiBackdrop } from "./ui";

/** These pages set the photograph into their own opening. */
const OWN = ["/", "/ava", "/create"];

/**
 * The confetti header behind every studio page (owner request, 28 Dec 2026), with clear space so titles sit on white.
 * The design editor is a workbench, so it gets a shorter gap and keeps its canvas in view.
 */
export function PageConfetti() {
  const path = usePathname();
  if (OWN.includes(path)) return null;
  const editor = /^\/create\/[^/]+$/.test(path);
  return (
    <>
      <ConfettiBackdrop fade="38%" />
      <div aria-hidden className={editor ? "h-28 sm:h-36" : "h-48 sm:h-64"} />
    </>
  );
}
