"use client";
import Link from "next/link";
import { useTransition } from "react";
import { CopyButton } from "@/components/copy-button";
import { askMessage, canDraft, type Concept, type Feed, FEED_WAYS, type FeedWay, feedNext } from "@/lib/concepts";
import { changeConceptAction, draftFromConceptAction } from "./actions";

type Done = { ok: string } | { error: string };

/** "I'd like this on my feed", and how. Used when adding something and when opening it. */
export function FeedFields({ value, onChange }: { value: Feed | null; onChange: (f: Feed | null) => void }) {
  return (
    <fieldset className="rounded-[14px] bg-white/80 p-4 ring-1 ring-inset ring-[rgb(188_0_7/0.2)]">
      <label className="flex min-h-8 cursor-pointer items-center gap-3 text-[14.5px] font-semibold text-ink">
        <input type="checkbox" className="h-5 w-5 accent-[var(--color-signal)]" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked ? { way: "ask" } : null)} />
        I&apos;d like this on my feed
      </label>
      {value && (
        <div className="mt-3 space-y-3">
          <div className="space-y-2" role="radiogroup" aria-label="How it gets there">
            {(Object.keys(FEED_WAYS) as FeedWay[]).map((w) => (
              <label key={w} className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug">
                <input type="radio" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-signal)]" checked={value.way === w} onChange={() => onChange({ ...value, way: w })} />
                <span>
                  <strong className="text-ink">{FEED_WAYS[w].label}.</strong> {FEED_WAYS[w].hint}
                </span>
              </label>
            ))}
          </div>
          {value.way !== "mine" && (
            <label className="block text-[14.5px] font-semibold text-ink">
              Whose post is it?
              <input className="input mt-1" maxLength={80} placeholder="Their name or @handle" value={value.by ?? ""} onChange={(e) => onChange({ ...value, by: e.target.value })} />
            </label>
          )}
        </div>
      )}
    </fieldset>
  );
}

/** Everything she wants to feature, with the one next step for each. */
export function FeedSection({ concepts, canEdit, say, onOpen }: { concepts: Concept[]; canEdit: boolean; say: (r: Done) => boolean; onOpen: (id: string) => void }) {
  const [busy, start] = useTransition();
  const list = concepts.filter((c): c is Concept & { feed: Feed } => Boolean(c.feed)).sort((a, b) => Number(Boolean(a.feed.done)) - Number(Boolean(b.feed.done)));
  const set = (c: Concept & { feed: Feed }, change: Partial<Feed>) => start(async () => void say(await changeConceptAction(c.id, { feed: { ...c.feed, ...change } })));
  const now = () => new Date().toISOString();
  return (
    <section id="feed" aria-labelledby="feed-title" className="scroll-mt-6">
      <h2 id="feed-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
        For your <em>feed</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15.5px]">Posts you love enough to share. Each one shows the next step, so the person who made it is always asked and always named.</p>
      {list.length === 0 ? (
        <p className="mt-5 rounded-[22px] bg-shell p-6 text-[15px] text-ink">None yet. When you add something, or open anything on your boards, tick &ldquo;I&apos;d like this on my feed&rdquo;.</p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {list.map((c) => {
            const f = c.feed;
            const picture = c.mime?.startsWith("image/");
            return (
              <li key={c.id} className="flex gap-4 rounded-[22px] bg-white p-4 ring-1 ring-inset ring-[rgb(188_0_7/0.2)] sm:p-5">
                <button type="button" onClick={() => onOpen(c.id)} aria-label={`Open ${c.name}`} className="h-32 w-24 shrink-0 cursor-pointer overflow-hidden rounded-[14px] bg-shell">
                  {picture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/files/${c.id}`} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="blend flex h-full items-center justify-center p-2 text-center font-serif text-[1rem] font-medium italic leading-tight text-ink">{c.mime?.startsWith("video/") ? "Video" : "Link"}</span>
                  )}
                </button>
                <div className="min-w-0 flex-1 text-[14px] leading-snug">
                  <span className="inline-block rounded-[8px] bg-rosemist px-2.5 py-0.5 text-[12.5px] font-semibold text-pinkdeep">{feedNext(f)}</span>
                  <h3 className="mt-2 text-[1.35rem] font-medium leading-tight text-ink">{c.name}</h3>
                  <p className="mt-1">
                    {FEED_WAYS[f.way].label}
                    {f.by && f.way !== "mine" ? ` · ${f.by}` : ""}
                  </p>
                  {canEdit && !f.done && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {f.way === "ask" && !f.yes && (
                        <>
                          <CopyButton text={askMessage(f.by)}>Copy the message</CopyButton>
                          {!f.asked && (
                            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => set(c, { asked: now() })}>
                              I&apos;ve asked
                            </button>
                          )}
                          <button type="button" className="btn btn-sm" disabled={busy} onClick={() => set(c, { asked: f.asked ?? now(), yes: now() })}>
                            They said yes
                          </button>
                        </>
                      )}
                      {canDraft(f) && !f.post && picture && (
                        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => start(async () => void say(await draftFromConceptAction(c.id)))}>
                          Make the draft
                        </button>
                      )}
                      {canDraft(f) && !f.post && !picture && <p className="w-full">Add the picture itself to make a draft. Ask for the original, because a screenshot looks soft.</p>}
                      {f.post && (
                        <Link href={`/content?tab=saved#${f.post}`} className="btn btn-primary btn-sm no-underline">
                          Open the draft
                        </Link>
                      )}
                      {f.way === "ours" && (
                        <Link href="/create?mode=canva" className="btn btn-primary btn-sm no-underline">
                          Start my version
                        </Link>
                      )}
                      {c.link && (
                        <a href={c.link} target="_blank" rel="noreferrer noopener" className="btn btn-sm no-underline">
                          Open the post
                        </a>
                      )}
                      {(f.way !== "ask" || f.yes) && (
                        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => set(c, { done: now() })}>
                          It&apos;s shared
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
