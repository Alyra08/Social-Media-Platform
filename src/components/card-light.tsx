"use client";
import { useEffect } from "react";
import { calm } from "./motion";

/** Tells the container under the pointer where the pointer is, so its light can follow (studio.css). Mouse only, and never when less movement is asked for. */
export function CardLight() {
  useEffect(() => {
    if (calm() || !window.matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const follow = (e: PointerEvent) => {
      if (frame || e.pointerType !== "mouse") return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = (e.target as Element | null)?.closest?.<HTMLElement>('#main :is(.card, .card-tint, [class*="rounded-[2"])');
        if (!box) return;
        const r = box.getBoundingClientRect();
        box.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
        box.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
      });
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      window.removeEventListener("pointermove", follow);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
