"use client";
import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { createSetAction, reviewCopyAction, reviewDesignAction, type DesignReviewState, type ReviewState } from "./actions";
import { DEFAULT_SIZES, SIZE_BUNDLES, SIZE_OPTIONS } from "@/lib/design/presets";

const IDEAS = [
  "A soft, feminine quote post: choose yourself every single time, with hearts",
  "Poster for the next circle: we saved you a seat, warm and inviting",
  "Bold red stripe post about asking for the raise you're owed",
  "Retro 70s flower post celebrating friendship after 40",
];

export type StyleCard = { key: string; name: string; hint: string; svg?: string };

/** A small outline rectangle in the size's shape, so sizes read at a glance (like Canva's size picker). */
function Shape({ ratio, on }: { ratio: string; on: boolean }) {
  const [a, b] = ratio.split(":").map(Number);
  const r = a / b;
  const w = r >= 1 ? 22 : Math.round(22 * r);
  const h = r >= 1 ? Math.round(22 / r) : 22;
  return (
    <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center">
      <span className={`block rounded-[3px] border-[1.5px] ${on ? "border-white" : "border-deepred"}`} style={{ width: w, height: h }} />
    </span>
  );
}

function Generate({ count }: { count: number }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary min-w-[11rem]" disabled={pending || count === 0} aria-live="polite">
      {pending ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden /> Creating {count}…
        </>
      ) : (
        <>
          <span aria-hidden>✦</span> Create {count} {count === 1 ? "design" : "designs"}
        </>
      )}
    </button>
  );
}

const chipCls =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[rgb(42_26_29/0.16)] bg-white px-3.5 py-1.5 text-[13.5px] font-medium text-ink transition-colors hover:border-ink aria-expanded:border-ink aria-expanded:bg-shell";

/** Create mode: one prompt → a design for every chosen platform size, in one look. */
export function StudioPrompt({ demo, styles }: { demo: boolean; styles: StyleCard[] }) {
  const [sizes, setSizes] = useState<string[]>(DEFAULT_SIZES);
  const [style, setStyle] = useState("auto");
  const [open, setOpen] = useState<"sizes" | "styles" | "ideas" | null>("sizes");
  const ref = useRef<HTMLTextAreaElement>(null);
  const toggle = (k: "sizes" | "styles" | "ideas") => setOpen((o) => (o === k ? null : k));
  const flip = (k: string) => setSizes((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  const groups = [...new Set(SIZE_OPTIONS.map((s) => s.group))];
  const styleName = styles.find((s) => s.key === style)?.name ?? "Let Ava choose";

  return (
    <form action={createSetAction} className="mx-auto w-full max-w-4xl">
      {sizes.map((k) => (
        <input key={k} type="hidden" name="sizes" value={k} />
      ))}
      <input type="hidden" name="style" value={style} />
      <div className="rounded-[26px] border border-[rgb(42_26_29/0.12)] bg-white p-3 focus-within:border-ink sm:p-4">
        <div className="flex gap-3 px-2 pt-2">
          <span className="mt-[3px] text-[18px] leading-none text-signal" aria-hidden>
            ✦
          </span>
          <label htmlFor="prompt" className="sr-only">
            Describe the post you want
          </label>
          <textarea
            ref={ref}
            id="prompt"
            name="prompt"
            required
            rows={3}
            maxLength={1200}
            placeholder="Describe the post you want. What it says, how it should feel, colours or motifs…"
            className="min-h-[84px] w-full resize-none bg-transparent text-[16.5px] leading-normal text-ink outline-none placeholder:text-charcoal/80"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[rgb(42_26_29/0.08)] px-1 pt-3">
          <button type="button" className={chipCls} aria-expanded={open === "sizes"} aria-controls="studio-sizes" onClick={() => toggle("sizes")}>
            <Shape ratio="4:5" on={false} />
            Sizes <span className="rounded-full bg-deepred px-2 text-[12px] font-bold text-white">{sizes.length}</span>
          </button>
          <button type="button" className={chipCls} aria-expanded={open === "styles"} aria-controls="studio-styles" onClick={() => toggle("styles")}>
            <span aria-hidden className="text-deepred">
              ◐
            </span>
            Style: <span className="font-bold">{styleName}</span>
          </button>
          <button type="button" className={chipCls} aria-expanded={open === "ideas"} aria-controls="studio-ideas" onClick={() => toggle("ideas")}>
            <span aria-hidden className="text-deepred">
              ✦
            </span>
            Ideas
          </button>
          <div className="ml-auto">
            <Generate count={sizes.length} />
          </div>
        </div>

        {open === "sizes" && (
          <div id="studio-sizes" className="mt-3 space-y-4 rounded-[20px] bg-hot/3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] font-bold text-ink">Quick sets:</span>
              {SIZE_BUNDLES.map((b) => (
                <button key={b.label} type="button" onClick={() => setSizes(b.keys)} className="rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-deepred ring-1 ring-inset ring-[rgb(158_9_98/0.2)] hover:bg-shell">
                  {b.label}
                </button>
              ))}
              <button type="button" onClick={() => setSizes([])} className="text-[12.5px] font-semibold text-charcoal underline">
                Clear
              </button>
            </div>
            {groups.map((g) => (
              <fieldset key={g}>
                <legend className="mb-2 text-[12px] font-bold uppercase tracking-wide text-charcoal">{g}</legend>
                <div className="flex flex-wrap gap-2">
                  {SIZE_OPTIONS.filter((s) => s.group === g).map((s) => {
                    const on = sizes.includes(s.key);
                    return (
                      <button
                        key={s.key}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        onClick={() => flip(s.key)}
                        className={`inline-flex min-h-10 items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-[13px] font-semibold transition-colors ${on ? "bg-deepred text-white" : "bg-white text-ink ring-1 ring-inset ring-[rgb(42_26_29/0.12)] hover:ring-ink"}`}
                      >
                        <Shape ratio={s.ratio} on={on} />
                        {s.label}
                        <span className={`font-normal ${on ? "text-white/85" : "text-charcoal"}`}>{s.ratio}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        )}

        {open === "styles" && (
          <div id="studio-styles" role="radiogroup" aria-label="Style" className="mt-3 rounded-[20px] bg-hot/3 p-4">
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {styles.map((s) => {
                const on = style === s.key;
                return (
                  <li key={s.key}>
                    <button type="button" role="radio" aria-checked={on} onClick={() => setStyle(s.key)} className="group block w-full text-left">
                      <span className={`block aspect-square overflow-hidden rounded-[14px] bg-white ring-inset transition-all ${on ? "ring-[3px] ring-deepred" : "ring-1 ring-[rgb(42_26_29/0.1)] group-hover:ring-ink"}`}>
                        {s.svg ? (
                          <span className="block h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: s.svg }} />
                        ) : (
                          <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-candy text-center">
                            <span className="text-[22px] text-deepred" aria-hidden>
                              ✦
                            </span>
                            <span className="px-2 text-[11px] font-semibold text-ink">Picked for each idea</span>
                          </span>
                        )}
                      </span>
                      <span className="mt-1.5 block text-[12.5px] font-bold leading-tight text-ink">{s.name}</span>
                      <span className="block text-[11.5px] leading-tight text-charcoal">{s.hint}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {open === "ideas" && (
          <ul id="studio-ideas" className="mt-3 grid gap-1 rounded-[20px] bg-hot/3 p-2">
            {IDEAS.map((i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    if (ref.current) {
                      ref.current.value = i;
                      ref.current.focus();
                    }
                    setOpen(null);
                  }}
                  className="w-full rounded-xl px-3 py-2 text-left text-[14px] text-ink hover:bg-white"
                >
                  {i}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mx-auto mt-4 max-w-xl text-center text-[13px] text-ink">
        {sizes.length === 0 ? "Choose at least one size." : `One idea, ${sizes.length} ${sizes.length === 1 ? "size" : "sizes"}. Each gets its best posting time, and you can edit every one before it goes for approval.`}
        {demo && " Demo mode: you write the captions; add the AI key for full drafts."}
      </p>
    </form>
  );
}

/* ───────────── Brand review ───────────── */

function ScoreRing({ score, label }: { score: number; label: string }) {
  const tone = score >= 90 ? "text-ink" : score >= 70 ? "text-deepred" : "text-signal";
  return (
    <div className="flex items-center gap-4">
      <span className={`relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full ${tone}`} role="img" aria-label={`Score ${score} out of 100`}>
        <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgb(158 9 98 / 0.12)" strokeWidth="3" />
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={`${(score / 100) * 97.4} 97.4`} strokeLinecap="round" />
        </svg>
        <span className="font-serif text-[1.9rem] font-medium leading-none lining-nums">{score}</span>
      </span>
      <p className="font-serif text-[1.6rem] font-medium leading-tight text-ink">{label}</p>
    </div>
  );
}

function Checklist({ items }: { items: { label: string; ok: boolean; detail?: string }[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((c) => (
        <li key={c.label} className="flex gap-2.5 text-[14px]">
          <span aria-hidden className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${c.ok ? "bg-ink text-white" : "bg-signal text-white"}`}>
            {c.ok ? "✓" : "✕"}
          </span>
          <span>
            <span className={c.ok ? "text-ink" : "font-semibold text-ink"}>{c.label}</span>
            <span className="sr-only">{c.ok ? ": passed" : ": needs fixing"}</span>
            {c.detail && <span className="block text-[12.5px] text-charcoal">{c.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

const panelCls = "rounded-[24px] bg-white p-5 ring-1 ring-inset ring-[rgb(158_9_98/0.12)] sm:p-6";

/** Review mode: copy and design tabs. */
export function ReviewPanel({ designs }: { designs: { id: string; label: string }[] }) {
  const [tab, setTab] = useState<"copy" | "design">("copy");
  return (
    <div className="mx-auto w-full max-w-4xl">
      <div role="tablist" aria-label="What to review" className="segmented segmented-sm mx-auto mb-5 flex w-fit">
        {(["copy", "design"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="seg">
            {t === "copy" ? "Words" : "Design or image"}
          </button>
        ))}
      </div>
      {tab === "copy" ? <CopyReview /> : <DesignReviewForm designs={designs} />}
    </div>
  );
}

function CopyReview() {
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(reviewCopyAction, null);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<"caption" | "headline" | "email">("caption");
  return (
    <div className="space-y-4">
      <form action={formAction} className={panelCls}>
        <input type="hidden" name="kind" value={kind} />
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-bold text-ink">This is a</span>
          {(["caption", "headline", "email"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} className={`rounded-full px-3 py-1 text-[13px] font-semibold ${kind === k ? "bg-deepred text-white" : "bg-shell text-ink hover:bg-rosemist"}`}>
              {k === "caption" ? "Caption" : k === "headline" ? "Headline" : "Email"}
            </button>
          ))}
        </div>
        <label htmlFor="copy" className="sr-only">
          Words to check
        </label>
        <textarea
          id="copy"
          name="copy"
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a caption, headline or email to check it against the brand brief…"
          className="w-full resize-y rounded-[18px] bg-hot/2 px-5 py-4 text-[16.5px] leading-relaxed text-ink outline-none ring-1 ring-inset ring-[rgb(158_9_98/0.1)] placeholder:text-charcoal focus:ring-2 focus:ring-ink"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] text-charcoal">
            {text.trim() ? text.trim().split(/\s+/).length : 0} words · {text.length} characters
          </p>
          <button className="btn btn-primary" disabled={pending || !text.trim()}>
            {pending ? "Checking…" : "Check it"}
          </button>
        </div>
      </form>

      {state && (
        <div className={`${panelCls} space-y-5`} aria-live="polite">
          <ScoreRing score={state.score} label={state.verdict} />
          <Checklist items={state.checklist} />
          {state.issues.length > 0 && (
            <ul className="space-y-2 border-t border-[rgb(158_9_98/0.08)] pt-4 text-[14.5px]">
              {state.issues.map((i, k) => (
                <li key={k} className="flex gap-3">
                  <span className={`${i.severity === "block" ? "pill-red" : "pill-ok"} pill shrink-0 text-[0.68rem]`}>{i.severity === "block" ? "Must fix" : "Consider"}</span>
                  <span>{i.detail}</span>
                </li>
              ))}
            </ul>
          )}
          {state.fixed && (
            <div className="rounded-[18px] bg-peachcream p-4 ring-1 ring-inset ring-[rgb(240_138_28/0.2)]">
              <p className="label text-deepred">Suggested fix</p>
              <p className="mt-2 whitespace-pre-wrap text-[15px] text-ink">{state.fixed}</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {state.changes.map((c) => (
                  <li key={c} className="pill text-[0.7rem]">
                    {c}
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-sm mt-3" onClick={() => setText(state.fixed ?? text)}>
                Use the fixed version
              </button>
              <p className="mt-2 text-[12px]">Fixes cover punctuation, emoji, spelling and avoid-list words. Unsourced figures are left for you to check.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const TARGETS: [string, string][] = [
  ["ig_portrait", "Instagram feed 4:5"],
  ["ig_square", "Instagram square 1:1"],
  ["story", "Story / Reel 9:16"],
  ["facebook", "Facebook 1.91:1"],
  ["linkedin", "LinkedIn 1.91:1"],
  ["pinterest", "Pinterest 2:3"],
  ["x", "X, Threads, Bluesky 16:9"],
];

function DesignReviewForm({ designs }: { designs: { id: string; label: string }[] }) {
  const [state, formAction, pending] = useActionState<DesignReviewState, FormData>(reviewDesignAction, null);
  return (
    <div className="space-y-4">
      <form action={formAction} className={`${panelCls} grid gap-4 sm:grid-cols-2`}>
        <label className="block text-[13px] font-bold text-ink">
          Upload an image (PNG, JPEG or WebP)
          <input type="file" name="file" accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full text-[13px] font-normal" />
        </label>
        <label className="block text-[13px] font-bold text-ink">
          …or choose one of your designs
          <select name="designId" className="select mt-2" defaultValue="">
            <option value="">Choose a design</option>
            {designs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[13px] font-bold text-ink">
          Where it will go
          <select name="target" className="select mt-2" defaultValue="ig_portrait">
            {TARGETS.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end justify-end">
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Checking…" : "Check the design"}
          </button>
        </div>
      </form>
      {state && "error" in state && (
        <p className="rounded-[18px] bg-deepred px-4 py-3 font-bold text-white" role="alert">
          {state.error}
        </p>
      )}
      {state && !("error" in state) && (
        <div className={`${panelCls} space-y-5`} aria-live="polite">
          <ScoreRing score={state.score} label={state.verdict} />
          <p className="text-[13px] text-charcoal">
            {state.name} · {state.w}×{state.h}
          </p>
          <Checklist items={state.checklist} />
          {state.notes.map((n) => (
            <p key={n} className="text-[13.5px]">
              {n}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
