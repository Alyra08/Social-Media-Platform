"use client";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";

export type View = { id: string; label: string; sections: readonly (readonly [string, string])[]; body: ReactNode };

/**
 * The Strategy page in four short views, so what she needs today isn't buried under what she reads once.
 * Every view stays on the page, and a link to any section opens the view it lives in.
 */
export function Views({ views }: { views: View[] }) {
  const [active, setActive] = useState(views[0].id);
  const [moved, setMoved] = useState(false); // only a change of view fades in, never the first page
  const top = useRef<HTMLDivElement>(null);

  const open = (id: string) => {
    const el = id ? document.getElementById(id) : null;
    const view = el?.closest<HTMLElement>("[data-view]")?.dataset.view;
    if (!el || !view) return;
    flushSync(() => setActive(view));
    el.scrollIntoView();
  };

  useEffect(() => {
    const go = () => open(decodeURIComponent(location.hash.slice(1)));
    const first = requestAnimationFrame(go);
    window.addEventListener("hashchange", go);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("hashchange", go);
    };
  }, []);

  // Links from one part of the page to another don't always fire a hash change, so they're caught here.
  const follow = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a || a.target || a.pathname !== location.pathname || !a.hash) return;
    const id = a.hash.slice(1);
    setTimeout(() => open(id));
  };

  const show = (id: string) => {
    setMoved(true);
    flushSync(() => setActive(id));
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };

  const view = views.find((v) => v.id === active) ?? views[0];
  return (
    <div onClickCapture={follow}>
      <div ref={top} />
      <div className="z-20 mb-10 border-b sm:sticky sm:top-0 border-[rgb(188_0_7/0.2)] bg-white pt-3">
        <div role="group" aria-label="Parts of your strategy" className="segmented">
          {views.map((v) => (
            <button key={v.id} type="button" aria-pressed={v.id === active} onClick={() => show(v.id)} className="seg">
              {v.label}
            </button>
          ))}
        </div>
        {/* The owner's running line, now only for the view that's open. The bar stays in reach on wider screens; on a phone it would cover too much. */}
        <nav aria-label="In this part" className="flex items-center flex-wrap gap-x-3.5 py-2.5">
          {view.sections.map(([id, label], i) => (
            <span key={id} className="inline-flex shrink-0 items-center gap-3.5">
              <a href={`#${id}`} className="inline-flex min-h-9 items-center font-serif text-[1.4rem] font-normal leading-none text-ink no-underline hover:text-deepred hover:italic focus-visible:text-deepred">
                {label}
              </a>
              {i < view.sections.length - 1 && (
                <span aria-hidden className="text-[12px] text-hot">
                  ✦
                </span>
              )}
            </span>
          ))}
        </nav>
      </div>
      {views.map((v) => (
        <div key={v.id} data-view={v.id} hidden={v.id !== active} className={`${moved ? "view-in" : ""} space-y-16 [&_[id]]:scroll-mt-6 sm:[&_[id]]:scroll-mt-44`}>
          {v.body}
        </div>
      ))}
    </div>
  );
}
