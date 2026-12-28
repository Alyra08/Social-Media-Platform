"use client";
import { useEffect, useState } from "react";
import { calm } from "./motion";

const WORDS = ["Now is our time", "Say it out loud", "Practical courage", "Women who've got your back", "Together", "Take up space", "Honest"];
const KEY = "sbf-opening";
const LASTS = 4200;

/**
 * The year's opening: what SBF is about, gathering into one warm light. Once a day, on the Overview.
 * It's decoration, so it's hidden from screen readers, any key or tap ends it, and it never plays for anyone who prefers less movement.
 */
export function Opening({ year, line, auto = true }: { year: string; line: string; auto?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const play = () => setOn(true);
    window.addEventListener("sbf:opening", play);
    if (!auto) return () => window.removeEventListener("sbf:opening", play);
    const today = new Date().toDateString();
    let first = false;
    try {
      first = localStorage.getItem(KEY) !== today;
      localStorage.setItem(KEY, today);
    } catch {
      // Private browsing: leave it out rather than play it on every visit.
    }
    const t = first && !calm() ? setTimeout(play, 0) : undefined;
    return () => {
      window.removeEventListener("sbf:opening", play);
      clearTimeout(t);
    };
  }, [auto]);
  useEffect(() => {
    if (!on) return;
    const end = () => setOn(false);
    const t = setTimeout(end, LASTS);
    window.addEventListener("keydown", end);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", end);
    };
  }, [on]);
  if (!on) return null;
  return (
    <div aria-hidden className="opening" onClick={() => setOn(false)}>
      <span className="opening-light" />
      {WORDS.map((w, i) => (
        <span key={w} className="opening-word font-serif" style={{ "--from": `${(360 / WORDS.length) * i - 90}deg`, "--wait": `${i * 0.07}s` } as React.CSSProperties}>
          {w}
        </span>
      ))}
      <span className="opening-year">
        <span className="block font-serif text-[clamp(4.5rem,13vw,9rem)] font-medium leading-none text-signal lining-nums">{year}</span>
        <em className="mt-2 block font-serif text-[clamp(1.4rem,3vw,2.2rem)] text-ink">{line}</em>
      </span>
      <span className="absolute bottom-8 text-[13px] text-charcoal">Tap to skip</span>
    </div>
  );
}

export function PlayOpening() {
  return (
    <button type="button" className="btn" onClick={() => window.dispatchEvent(new Event("sbf:opening"))}>
      Play the opening
    </button>
  );
}
