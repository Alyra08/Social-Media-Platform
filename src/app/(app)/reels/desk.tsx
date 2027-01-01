"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Notes } from "@/components/notes";
import { checkCaption, checkScript, rankLines, reuse, starter, type Day } from "@/lib/reels";
import { ASK_FIRST } from "@/lib/formats";
import type { Idea } from "@/lib/ideas";
import { dropIdeaAction, keepIdeaAction, writeReelAction } from "./actions";

const LENGTHS = [15, 30, 45, 60];
const TABS = [
  ["lines", "First lines"],
  ["script", "Script"],
  ["caption", "Caption"],
  ["reuse", "Something longer"],
] as const;
type Tab = (typeof TABS)[number][0];

const HELP: Record<Tab, string> = {
  lines: "Write a few, one on each line. The strongest comes first.",
  script: "One sentence on each line. Read it out loud once, too.",
  caption: "Paste the whole caption, hashtags included.",
  reuse: "Paste a Sunday note, a podcast transcript or an article. If another woman is in it, get her yes first.",
};
const LABEL: Record<Tab, string> = { lines: "Your first lines", script: "Your script or slides", caption: "Your caption", reuse: "Your longer piece" };

const KIND: Record<Tab, string> = { lines: "First lines", script: "Script or slides", caption: "Caption", reuse: "Longer piece" };

const niceDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "long" });

/** The week and the writing desk share one state, so "Write this one" can fill the desk. Typing stays in the browser. */
export function Desk({ week, ideas, ai, canWrite }: { week: Day[]; ideas: Idea[]; ai: boolean; canWrite: boolean }) {
  const first = week[0];
  const [tab, setTab] = useState<Tab>("script");
  const [text, setText] = useState<Record<Tab, string>>({ lines: "", script: starter(first.line, first.ending, first.format), caption: "", reuse: "" });
  const [format, setFormat] = useState(first.format);
  const [target, setTarget] = useState(30);
  const [idea, setIdea] = useState("");
  const [onScreen, setOnScreen] = useState("");
  const [said, setSaid] = useState("");
  const [kept, setKept] = useState(ideas);
  const [removed, setRemoved] = useState<Idea | null>(null);
  const [keptSaid, setKeptSaid] = useState("");
  const [busy, start] = useTransition();
  const [keeping, startKeeping] = useTransition();
  const desk = useRef<HTMLElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  const write = (line: string, ending: string, f: string) => {
    setText((t) => ({ ...t, script: starter(line, ending, f) }));
    setFormat(f);
    setOnScreen("");
    setTab("script");
    setSaid("The outline is ready. Fill in the brackets.");
    desk.current?.scrollIntoView({ block: "start" });
    box.current?.focus({ preventScroll: true });
  };
  // The bank of first lines sits further down the page and hands its lines to this desk.
  const writeRef = useRef(write);
  useEffect(() => {
    writeRef.current = write;
  });
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ line: string; ending: string; format: string }>).detail;
      writeRef.current(d.line, d.ending, d.format);
    };
    window.addEventListener("sbf:write-line", on);
    return () => window.removeEventListener("sbf:write-line", on);
  }, []);
  const ava = () =>
    start(async () => {
      const r = await writeReelAction({ idea, format, seconds: target });
      if ("error" in r) return setSaid(r.error);
      setText((t) => ({ ...t, script: r.draft.script.join("\n"), caption: r.draft.caption }));
      setOnScreen(r.draft.onScreen);
      setTab("script");
      setSaid("Ava's draft is in the script and caption. Make it sound like you before you use it.");
    });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text[tab]);
      setSaid("Copied.");
    } catch {
      setSaid("Your browser blocked copying. Select the words and copy them yourself.");
    }
  };

  const keep = (kind: string, words: string, done: (error?: string) => void) =>
    startKeeping(async () => {
      const r = await keepIdeaAction({ kind, text: words });
      if ("error" in r) return done(r.error);
      setKept(r.ideas);
      done();
    });
  const drop = (i: Idea) =>
    startKeeping(async () => {
      const r = await dropIdeaAction(i.id);
      if ("error" in r) return setKeptSaid(r.error);
      setKept(r.ideas);
      setRemoved(i);
      setKeptSaid("Removed.");
    });
  const open = (i: Idea) => {
    setText((t) => ({ ...t, [i.kind]: i.text }));
    setTab(i.kind);
    setOnScreen("");
    setSaid("It's back in the box. The kept copy stays until you remove it.");
    desk.current?.scrollIntoView({ block: "start" });
    box.current?.focus({ preventScroll: true });
  };

  const value = text[tab];
  const [today, ...rest] = [first, ...week.filter((d) => d !== first)];

  return (
    <>
      <section id="week" aria-labelledby="week-title" className="scroll-mt-6">
        <h2 id="week-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Your next <em>seven days</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">A post every day, a letter on Sundays, and time for the women who answer. Days you&apos;ve already drafted show your own words.</p>
        <div className="mt-7 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col items-start self-start rounded-[24px] bg-peachcream p-6 sm:p-8">
            <p className="label text-deepred">
              {today.label} {niceDate(today.date)}
            </p>
            <p className="mt-2 text-[14.5px] font-bold text-ink">
              {today.name} · {today.format}
            </p>
            <p className="mt-5 font-serif text-[2rem] font-medium leading-[1.12] text-ink sm:text-[2.3rem]">{today.line}</p>
            <p className="mt-4 text-[15.5px] text-ink">
              End with: <strong>{today.ending}</strong>
            </p>
            {today.draft ? (
              <Link href={`/content?post=${today.draft}#${today.draft}`} className="btn btn-primary mt-7">
                Open today&apos;s post
              </Link>
            ) : (
              <button type="button" className="btn btn-primary mt-7" onClick={() => write(today.line, today.ending, today.format)}>
                Write this one
              </button>
            )}
          </div>
          <ol className="divide-y divide-[rgb(188_0_7/0.2)]">
            {rest.map((d) => (
              <li key={d.date} className="grid gap-x-5 gap-y-1 py-4 first:pt-0 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-start">
                <p className="text-[14px]">
                  <span className="block font-bold text-ink">{d.label}</span>
                  {niceDate(d.date)}
                </p>
                <div>
                  <p className="text-[14px]">
                    {d.name} · {d.format}
                  </p>
                  <p className="mt-0.5 font-serif text-[1.35rem] font-medium leading-snug text-ink">{d.line}</p>
                  <p className="mt-1 text-[14px]">{d.ending}</p>
                  {d.note && (
                    <p className="mt-1 text-[14px]">
                      <Link href="/website/newsletter" className="font-bold">
                        {d.note}
                      </Link>
                    </p>
                  )}
                </div>
                {d.draft ? (
                  <Link href={`/content?post=${d.draft}#${d.draft}`} className="flex min-h-11 items-center text-[14px] font-bold" aria-label={`Open ${d.label}'s post`}>
                    Open it
                  </Link>
                ) : (
                  <button type="button" className="min-h-11 cursor-pointer text-left text-[14px] font-bold text-deepred underline underline-offset-4" onClick={() => write(d.line, d.ending, d.format)} aria-label={`Write ${d.label}'s post`}>
                    Write it
                  </button>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="write" ref={desk} aria-labelledby="write-title" className="scroll-mt-6">
        <h2 id="write-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Write it, then <em>check it</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Your words are checked in this window as you type. They aren&apos;t saved unless you keep them.</p>

        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="What are you writing?">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-11 cursor-pointer rounded-[14px] px-4 text-[14px] font-bold ring-1 ring-inset ${tab === k ? "bg-signal text-white ring-signal" : "bg-white text-ink ring-blush hover:bg-shell"}`}>
              {l}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-2">
          <div>
            <label htmlFor="desk-text" className="label text-deepred">
              {LABEL[tab]}
            </label>
            <p id="desk-help" className="mb-3 mt-1 text-[14.5px]">
              {HELP[tab]}
            </p>
            {tab === "script" && onScreen && (
              <p className="mb-3 rounded-[14px] bg-peachcream px-4 py-3 text-[15px] text-ink">
                On the first frame: <strong>{onScreen}</strong>
              </p>
            )}
            <textarea ref={box} id="desk-text" aria-describedby="desk-help" className="textarea !rounded-[14px]" rows={10} maxLength={20000} value={value} onChange={(e) => setText((t) => ({ ...t, [tab]: e.target.value }))} />
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
              <button type="button" className="btn" onClick={copy} disabled={!value.trim()}>
                Copy
              </button>
              {canWrite && (
                <button type="button" className="btn" onClick={() => keep(tab, value, (e) => setSaid(e ?? "Kept. It's further down this page, under Kept for later."))} disabled={keeping || !value.trim()}>
                  Keep for later
                </button>
              )}
              <Link href="/create" className="text-[14px] font-bold">
                Make the design
              </Link>
              {tab === "script" && format === "Reel" && (
                <label className="ml-auto flex items-center gap-2 text-[14px] font-bold text-ink">
                  Length
                  <select className="select !w-auto !rounded-[14px]" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                    {LENGTHS.map((n) => (
                      <option key={n} value={n}>
                        {n} seconds
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <p role="status" className="mt-3 min-h-6 text-[14.5px] font-bold text-ink">
              {said}
            </p>

            {canWrite && (
              <div className="mt-5 border-t border-[rgb(188_0_7/0.2)] pt-6">
                <h3 className="label text-deepred">Ask Ava for a draft</h3>
                {ai ? (
                  <>
                    <label htmlFor="desk-idea" className="mt-2 block text-[14.5px]">
                      What&apos;s it about? She leaves gaps for anything only you know.
                    </label>
                    <p className="mt-1 text-[14.5px]">{ASK_FIRST}</p>
                    <input id="desk-idea" className="input mt-3 !rounded-[14px]" maxLength={800} value={idea} onChange={(e) => setIdea(e.target.value)} />
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <select aria-label="Format" className="select !w-auto !rounded-[14px]" value={format} onChange={(e) => setFormat(e.target.value)}>
                        <option>Reel</option>
                        <option>Carousel</option>
                      </select>
                      <button type="button" className="btn btn-primary" onClick={ava} disabled={busy || idea.trim().length < 8}>
                        {busy ? "Ava's writing" : "Draft it"}
                      </button>
                    </div>
                    {(text.script.trim() || text.caption.trim()) && <p className="mt-2 text-[14px]">Her draft replaces the script and caption you have here.</p>}
                  </>
                ) : (
                  <p className="mt-2 text-[14.5px]">
                    Ava can draft these once her key is added in <Link href="/settings#keys">Settings</Link>. The outlines and checks work without it.
                  </p>
                )}
              </div>
            )}
          </div>
          <div>
            <Results tab={tab} value={value} target={target} reel={format === "Reel"} onUse={write} />
          </div>
        </div>
      </section>

      <section id="kept" aria-labelledby="kept-title" className="scroll-mt-6">
        <h2 id="kept-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Kept <em>for later</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">{kept.length ? "Lines and scripts waiting for their day. Nothing here is posted." : "Nothing yet. When a line is good but the day is wrong, choose Keep for later above and it'll wait here."}</p>
        {kept.length > 0 && (
          <ul className="mt-6 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
            {kept.map((i) => {
              const first = i.text.split("\n")[0];
              return (
                <li key={i.id} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-serif text-[1.35rem] font-medium leading-snug text-ink [overflow-wrap:anywhere]">{first}</p>
                    <p className="mt-0.5 text-[14px]">
                      {KIND[i.kind]}, kept {new Date(i.at).toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "long" })}
                    </p>
                  </div>
                  <div className="flex gap-x-5">
                    <button type="button" className="min-h-11 cursor-pointer text-[14px] font-bold text-deepred underline underline-offset-4" onClick={() => open(i)} aria-label={`Open ${first}`}>
                      Open
                    </button>
                    {canWrite && (
                      <button type="button" className="min-h-11 cursor-pointer text-[14px] font-bold text-ink underline underline-offset-4" onClick={() => drop(i)} disabled={keeping} aria-label={`Remove ${first}`}>
                        Remove
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p role="status" className="mt-3 flex min-h-6 flex-wrap items-center gap-x-4 text-[14.5px] font-bold text-ink">
          {keptSaid}
          {removed && (
            <button
              type="button"
              className="min-h-11 cursor-pointer text-deepred underline underline-offset-4"
              disabled={keeping}
              onClick={() =>
                keep(removed.kind, removed.text, (e) => {
                  setKeptSaid(e ?? "It's back.");
                  if (!e) setRemoved(null);
                })
              }
            >
              Put it back
            </button>
          )}
        </p>
      </section>
    </>
  );
}

function Results({ tab, value, target, reel, onUse }: { tab: Tab; value: string; target: number; reel: boolean; onUse: (line: string, ending: string, format: string) => void }) {
  if (!value.trim()) return <p className="rounded-[14px] bg-peachcream px-5 py-6 text-[15px] text-ink">What&apos;s working, and what to change, shows here as you write.</p>;

  if (tab === "lines") {
    return (
      <ol className="space-y-8">
        {rankLines(value).map((r) => (
          <li key={r.line}>
            <p className="font-serif text-[1.5rem] font-medium leading-snug text-ink">{r.line}</p>
            <p className="mb-3 mt-1 text-[14px]">
              {r.shape ? `${r.shape.name} · ` : ""}about {Math.max(1, Math.round(r.seconds))} {Math.round(r.seconds) <= 1 ? "second" : "seconds"} to say
            </p>
            <Notes notes={r.notes} />
          </li>
        ))}
      </ol>
    );
  }

  if (tab === "script") {
    const s = checkScript(value, target);
    // Slides are read, not spoken, so timing doesn't apply to a carousel.
    const notes = reel ? s.notes : s.notes.filter((n) => !/second|length you chose|line runs/.test(n.text));
    return (
      <>
        <h3 className="label text-deepred">{reel ? `About ${Math.round(s.total)} of ${target} seconds` : `${s.beats.length} ${s.beats.length === 1 ? "slide" : "slides"}`}</h3>
        <ol className="mb-7 mt-3 divide-y divide-[rgb(188_0_7/0.2)]">
          {s.beats.map((b, i) => (
            <li key={i} className="flex gap-4 py-2.5 text-[15px] leading-snug text-ink">
              <span className="w-12 shrink-0 text-[14px] lining-nums text-charcoal">{reel ? `${Math.round(b.start)}s` : i + 1}</span>
              <span className={`min-w-0 flex-1 ${reel && b.long ? "font-bold text-deepred" : ""}`}>{b.text}</span>
            </li>
          ))}
        </ol>
        <Notes notes={notes} />
      </>
    );
  }

  if (tab === "caption") {
    const c = checkCaption(value);
    return (
      <>
        <h3 className="label text-deepred">What she sees before she taps</h3>
        <p className="mb-7 mt-3 rounded-[14px] bg-peachcream px-5 py-4 text-[16px] text-ink [overflow-wrap:anywhere]">
          {c.shown}
          {c.hidden && <span className="text-charcoal"> … more</span>}
        </p>
        <Notes notes={c.notes} />
      </>
    );
  }

  const pieces = reuse(value);
  if (!pieces.length) return <p className="rounded-[14px] bg-peachcream px-5 py-6 text-[15px] text-ink">No short line stands out yet. Paste a little more, or pull out the sentence you&apos;d say to a friend.</p>;
  return (
    <>
      <h3 className="label text-deepred">Lines that could stand alone</h3>
      <ul className="mt-2 divide-y divide-[rgb(188_0_7/0.2)]">
        {pieces.map((p) => (
          <li key={p.line} className="py-4">
            <p className="font-serif text-[1.35rem] font-medium leading-snug text-ink">{p.line}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-5 text-[14px]">
              <span>
                {p.day}, {p.name} · {p.format}
              </span>
              <button type="button" className="min-h-11 cursor-pointer font-bold text-deepred underline underline-offset-4" onClick={() => onUse(p.line, "Is it only me?", p.format)} aria-label={`Write a post from: ${p.line}`}>
                Write it
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
