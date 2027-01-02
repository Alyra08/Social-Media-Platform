"use client";
import { useRef, useState, useTransition } from "react";
import { type Entry, type Group, groups, keptPer1000, leader, MIN_POSTS, NUMBERS, SHAPES, SUBJECTS } from "@/lib/resonates";
import { dropEntryAction, saveEntryAction } from "./actions";

const name = (list: readonly { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? id;
const day = (d: string) => new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
const count = new Intl.NumberFormat("en-AU");

/** Her own posts and ones she's seen, three days on. An empty box means nobody can see that number. */
export function Record({ entries: saved, canWrite, today }: { entries: Entry[]; canWrite: boolean; today: string }) {
  const [entries, setEntries] = useState(saved);
  const [mine, setMine] = useState(true);
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const run = (job: Promise<{ entries: Entry[] } | { error: string }>, done: string, after?: () => void) =>
    start(async () => {
      const r = await job;
      if ("error" in r) return setSaid(r.error);
      setEntries(r.entries);
      setSaid(done);
      after?.();
    });

  return (
    <section id="record" aria-labelledby="record-title" className="scroll-mt-6">
      <h2 id="record-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
        Your <em>record</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15.5px]">Three days after you post, add the numbers from Instagram or Facebook. This is where the studio learns what your women send on.</p>

      <div className="mt-7 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {canWrite && (
          <form
            ref={form}
            className="self-start rounded-[22px] bg-shell p-6 sm:p-7"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const get = (k: string) => String(f.get(k) ?? "");
              run(
                saveEntryAction({ mine, title: get("title"), link: get("link"), subject: get("subject"), shape: get("shape"), note: get("note"), date: get("date"), numbers: Object.fromEntries(NUMBERS.map((n) => [n.id, get(n.id)])) }),
                "Saved.",
                () => form.current?.reset(),
              );
            }}
          >
            <fieldset>
              <legend className="text-[13.5px] font-semibold text-ink">Whose post is it?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {[true, false].map((m) => (
                  <button key={String(m)} type="button" aria-pressed={mine === m} onClick={() => setMine(m)} className={`min-h-11 cursor-pointer rounded-[10px] px-4 text-[14.5px] text-ink ring-1 ring-inset ring-blush ${mine === m ? "bg-blush font-semibold" : "bg-white hover:bg-rosemist"}`}>
                    {m ? "Mine" : "Someone else's"}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="mt-4 block text-[13.5px] font-semibold text-ink">
              {mine ? "Its first line" : "Who posted it, and what it says"}
              <input name="title" required maxLength={300} className="input mt-1" />
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-[13.5px] font-semibold text-ink">
                What it&apos;s about
                <select name="subject" className="input mt-1">
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[13.5px] font-semibold text-ink">
                What kind of post
                <select name="shape" className="input mt-1">
                  {SHAPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[13.5px] font-semibold text-ink">
                Link, if you have it
                <input name="link" type="url" maxLength={500} className="input mt-1" />
              </label>
              <label className="text-[13.5px] font-semibold text-ink">
                Day it was posted
                <input name="date" type="date" defaultValue={today} max={today} className="input mt-1" />
              </label>
            </div>
            <fieldset className="mt-5">
              <legend className="text-[13.5px] font-semibold text-ink">The numbers</legend>
              <p className="mt-0.5 text-[13.5px]">{mine ? "You'll find them under View insights on the post." : "Only what you can see on the post. Saves are private, so leave them empty."}</p>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {NUMBERS.filter((n) => mine || n.id !== "follows").map((n) => (
                  <label key={n.id} className="text-[13px] font-semibold text-ink">
                    {n.name}
                    <input name={n.id} type="number" min={0} step={1} inputMode="numeric" className="input mt-1" />
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="mt-4 block text-[13.5px] font-semibold text-ink">
              {mine ? "What did you notice?" : "Why did it stop you?"}
              <input name="note" maxLength={500} className="input mt-1" />
            </label>
            <button className="btn btn-primary mt-5" disabled={busy}>
              {busy ? "One moment" : "Save it"}
            </button>
            <p role="status" className="mt-2 min-h-6 text-[14.5px] font-semibold text-ink">
              {said}
            </p>
          </form>
        )}
        <div className="space-y-8">
          <Board title="By subject" list={groups(entries, "subject")} />
          <Board title="By kind of post" list={groups(entries, "shape")} />
        </div>
      </div>

      {entries.length > 0 && (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {entries.map((e) => {
            const kept = e.mine ? keptPer1000(e) : null;
            return (
              <li key={e.id} className="rounded-[22px] bg-white p-5 text-[14.5px] ring-1 ring-inset ring-blush">
                <p className="text-[13px] font-semibold text-deepred">{e.mine ? "Yours" : "Seen"}, {day(e.date)}</p>
                <p className="mt-1 font-serif text-[1.35rem] font-medium leading-snug text-ink">{e.link ? <a href={e.link} target="_blank" rel="noreferrer">{e.title}</a> : e.title}</p>
                <p className="mt-1 text-[13.5px]">
                  {name(SUBJECTS, e.subject)}. {name(SHAPES, e.shape)}.
                </p>
                <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                  {NUMBERS.filter((n) => e.numbers[n.id] !== undefined).map((n) => (
                    <div key={n.id} className="flex gap-1.5">
                      <dt>{n.name}</dt>
                      <dd className="font-semibold text-ink lining-nums">{count.format(e.numbers[n.id]!)}</dd>
                    </div>
                  ))}
                </dl>
                {kept !== null && <p className="mt-2 text-ink lining-nums">{kept} sent or saved for every 1,000 women who saw it.</p>}
                {e.note && <p className="mt-2">{e.note}</p>}
                {canWrite && (
                  <button type="button" disabled={busy} onClick={() => run(dropEntryAction(e.id), "Removed.")} aria-label={`Remove: ${e.title}`} className="mt-1 min-h-11 cursor-pointer text-[13.5px] font-semibold text-deepred underline underline-offset-4">
                    Remove
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Board({ title, list }: { title: string; list: Group[] }) {
  const lead = leader(list);
  return (
    <div>
      <h3 className="text-[1.5rem] font-medium text-ink">{title}</h3>
      <p className="mt-1 text-[14.5px]">
        {lead ? `${lead.name} is ahead so far. Ava leans that way when it suits the post.` : list.length ? `Too early to say. Two groups need ${MIN_POSTS} posts each, and one has to be clearly ahead.` : "Nothing yet. It starts with your first post that has reach, shares and saves."}
      </p>
      {list.length > 0 && (
        <ul className="mt-3 divide-y divide-[rgb(188_0_7/0.2)]">
          {list.map((g) => (
            <li key={g.id} className="flex items-baseline justify-between gap-4 py-2.5 text-[14.5px] text-ink">
              <span className={g.id === lead?.id ? "font-semibold text-deepred" : ""}>{g.name}</span>
              <span className="shrink-0 text-[13.5px] lining-nums">
                {g.kept} per 1,000, from {g.posts} {g.posts === 1 ? "post" : "posts"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
