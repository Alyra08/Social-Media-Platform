"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Movement, after the planner Reel the owner loved (28 Dec 2026): numbers count up, charts draw themselves, colours blend.
 * Every page is complete without it. Anyone whose device asks for less movement sees the finished page at once.
 */
export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Turns true the first time the element comes into view, and stays true. */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || calm()) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setSeen(true);
      io.disconnect();
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

const NUMBER = /\d[\d,]*(?:\.\d+)?/;
/** The number partway there, written the same way as the finished one: "1,240 views" at half is "620 views". */
export function partway(text: string, t: number): string {
  const m = text.match(NUMBER);
  if (!m) return text;
  const decimals = m[0].split(".")[1]?.length ?? 0;
  const n = Number(m[0].replace(/,/g, "")) * t;
  return text.replace(NUMBER, () => n.toLocaleString("en-AU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: m[0].includes(",") }));
}

/** Where a count starts. Not zero: the finished number is already on the page, and dropping to nothing looks like a fault. */
const START = 0.6;

/** Counts up to a number when it's first seen. Screen readers only ever hear the finished one. */
export function CountUp({ value, className = "", ms = 900 }: { value: string | number; className?: string; ms?: number }) {
  const text = String(value);
  const [ref, seen] = useSeen<HTMLSpanElement>();
  const [t, setT] = useState(1);
  useEffect(() => {
    if (!seen) return;
    let frame = 0;
    const from = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - from) / ms));
      setT(1 - (1 - START) * (1 - p) ** 3);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // A hidden tab pauses the frames, so the finished number is never left waiting.
    const done = setTimeout(() => setT(1), ms + 200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(done);
    };
  }, [seen, ms]);
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{t < 1 ? partway(text, t) : text}</span>
    </span>
  );
}
