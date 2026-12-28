"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import type { TasteRule } from "@/lib/taste-test";
import { MAX_PICTURES, MIN_PICTURES } from "@/lib/taste-limits";
import { findTasteAction, keepTasteRuleAction } from "./actions";

type Side = "love" | "not";
type Pic = { id: string; src: string };

/** Shrinks a picture in the browser, so only a small copy ever leaves the computer. */
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.8);
}

const SIDES: { side: Side; title: string; tint: string }[] = [
  { side: "love", title: "Posts I love", tint: "bg-shell" },
  { side: "not", title: "Not for me", tint: "bg-peachcream" },
];

export function TasteTest({ ai, canUse }: { ai: boolean; canUse: boolean }) {
  const [pics, setPics] = useState<Record<Side, Pic[]>>({ love: [], not: [] });
  const [rules, setRules] = useState<(TasteRule & { kept?: boolean })[]>([]);
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();
  const ready = pics.love.length >= MIN_PICTURES && pics.not.length >= MIN_PICTURES;

  const add = async (side: Side, files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_PICTURES - pics[side].length;
    const done = await Promise.allSettled([...files].slice(0, room).map(shrink));
    const good = done.flatMap((d) => (d.status === "fulfilled" ? [{ id: crypto.randomUUID(), src: d.value }] : []));
    setPics((p) => ({ ...p, [side]: [...p[side], ...good].slice(0, MAX_PICTURES) }));
    setSaid(files.length > room ? `Ten is the most on each side, so I kept the first ${room}.` : good.length < done.length ? "One of those couldn't be opened. Try a JPG or a screenshot." : "");
  };
  const find = () =>
    start(async () => {
      setSaid("");
      const r = await findTasteAction({ love: pics.love.map((p) => p.src), not: pics.not.map((p) => p.src) });
      if ("error" in r) return setSaid(r.error);
      setRules(r.rules);
      setSaid(r.rules.length ? "Keep only the ones that sound like you." : "The two sets look too alike to tell apart. Try some you feel more strongly about.");
    });
  const keep = (n: number) =>
    start(async () => {
      const r = await keepTasteRuleAction(rules[n].area, rules[n].rule);
      if ("error" in r) return setSaid(r.error);
      setRules((all) => all.map((x, i) => (i === n ? { ...x, kept: true } : x)));
      setSaid("Kept. New drafts follow it from now on.");
    });

  return (
    <div className="mt-6">
      <div className="grid gap-4 md:grid-cols-2">
        {SIDES.map(({ side, title, tint }) => (
          <div key={side} className={`rounded-[22px] p-5 sm:p-6 ${tint}`}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[1.5rem] font-medium text-ink">{title}</h3>
              <span className="text-[14px] lining-nums">
                {pics[side].length} of {MAX_PICTURES}
              </span>
            </div>
            {pics[side].length > 0 && (
              <ul className="mt-4 grid grid-cols-5 gap-2">
                {pics[side].map((p, n) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setPics((all) => ({ ...all, [side]: all[side].filter((x) => x.id !== p.id) }))} aria-label={`Remove picture ${n + 1} from ${title.toLowerCase()}`} title="Remove" className="block w-full overflow-hidden rounded-[8px] hover:opacity-70">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.src} alt="" className="aspect-[4/5] w-full object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label className="btn btn-sm mt-4 cursor-pointer bg-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
              Add pictures
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                aria-label={`Add pictures: ${title.toLowerCase()}`}
                onChange={(e) => {
                  void add(side, e.target.files).then(() => {
                    e.target.value = "";
                  });
                }}
              />
            </label>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="btn btn-primary" disabled={!ai || !canUse || !ready || busy} onClick={find}>
          {busy ? "Looking" : "Find the rules"}
        </button>
        <p className="max-w-xl flex-1 basis-64 text-[14px]">
          {!ai ? "This needs the Anthropic key, in Settings." : !canUse ? "Only the owner can do this one." : `At least ${MIN_PICTURES} on each side; ten is better. This uses a little of your Anthropic credit. Small copies go to Anthropic to be compared, and the studio doesn't save them, so leave out private messages.`}
        </p>
      </div>
      <p role="status" className={said ? "mt-4 text-[15px] font-bold text-ink" : "sr-only"}>
        {said}
      </p>
      {rules.length > 0 && (
        <ol className="mt-4 border-t border-[rgb(188_0_7/0.2)]">
          {rules.map((r, n) => (
            <li key={r.rule} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3 border-b border-[rgb(188_0_7/0.2)] py-5">
              <div className="min-w-0 max-w-2xl flex-1 basis-72">
                <p className="text-[14px]">{r.area === "visual" ? "How it looks" : "How it sounds"}</p>
                <p className="font-serif text-[1.4rem] font-medium leading-snug text-ink">{r.rule}</p>
                <p className="mt-1 text-[14.5px]">{r.because}</p>
                {r.clash && (
                  <p className="mt-2 text-[14.5px]">
                    <strong className="text-ink">Your brand brief says otherwise:</strong> {r.clash} The brief wins unless you change it.
                  </p>
                )}
              </div>
              <button type="button" className="btn btn-sm" disabled={busy || r.kept} onClick={() => keep(n)}>
                {r.kept ? "Kept" : "Keep this"}
              </button>
            </li>
          ))}
        </ol>
      )}
      {rules.some((r) => r.kept) && (
        <p className="mt-4 text-[14.5px]">
          Change or remove a rule any time in <Link href="/intelligence">what the studio has learned</Link>.
        </p>
      )}
    </div>
  );
}
