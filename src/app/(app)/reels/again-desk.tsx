"use client";
import { useState, useTransition } from "react";
import { LEAN_WINS, leaning, nextStep, type Test, testState, WAYS, wayScores } from "@/lib/again";
import { checkLine } from "@/lib/reels";
import { dropTestAction, openAgainAction, saveResultAction, startTestAction } from "./actions";

type Loved = { hook: string; kept: number };
const EMPTY = Object.fromEntries(WAYS.map((w) => [w.id, ""]));

/** One post that landed, five ways in, then the numbers three days later. Nothing here posts to Instagram. */
export function AgainDesk({ loved, tests: saved, ai, canWrite, now }: { loved: Loved[]; tests: Test[]; ai: boolean; canWrite: boolean; now: string }) {
  const [post, setPost] = useState(loved[0]?.hook ?? "");
  const [lines, setLines] = useState<Record<string, string>>(EMPTY);
  const [search, setSearch] = useState("");
  const [tests, setTests] = useState(saved);
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();

  const choose = (hook: string) => {
    setPost(hook);
    setSearch("");
  };
  const ava = () =>
    start(async () => {
      const r = await openAgainAction(post);
      if ("error" in r) return setSaid(r.error);
      setLines({ ...EMPTY, ...Object.fromEntries(r.draft.ways.map((w) => [w.id, w.line])) });
      setSearch(r.draft.search);
      setSaid("Ava's five are in the boxes. Change anything that doesn't sound like you.");
    });
  const run = (job: Promise<{ tests: Test[] } | { error: string }>, done: string) =>
    start(async () => {
      const r = await job;
      if ("error" in r) return setSaid(r.error);
      setTests(r.tests);
      setSaid(done);
    });

  return (
    <section id="again" aria-labelledby="again-title" className="scroll-mt-6">
      <h2 id="again-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
        Say it <em>again</em>
      </h2>
      <p className="mt-2 max-w-2xl text-[15.5px]">If it helped once, most women still haven&apos;t seen it. Keep the clip, change the first line, and see who it reaches this time.</p>

      <div className="mt-7 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="self-start rounded-[22px] bg-shell p-6 sm:p-7">
          <h3 className="text-[1.5rem] font-medium text-ink">1. Choose the post</h3>
          {loved.length > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {loved.map((l) => (
                <li key={l.hook}>
                  <button type="button" aria-pressed={post === l.hook} onClick={() => choose(l.hook)} className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left text-[14.5px] text-ink ring-1 ring-inset ${post === l.hook ? "bg-blush ring-blush" : "bg-white ring-blush hover:bg-rosemist"}`}>
                    {l.hook}
                    <span className="shrink-0 text-[12.5px] lining-nums">{l.kept} kept per 1,000</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14.5px]">Your most sent and saved posts will wait here once a real account is connected. Until then, type one in.</p>
          )}
          <label htmlFor="again-post" className="mt-4 block text-[13.5px] font-semibold text-ink">
            {loved.length > 0 ? "Or type its first line" : "Its first line"}
          </label>
          <input id="again-post" className="input mt-1" maxLength={300} value={post} onChange={(e) => choose(e.target.value)} />
          {canWrite && ai && (
            <>
              <button type="button" className="btn btn-primary mt-4" onClick={ava} disabled={busy || post.trim().length < 8}>
                {busy ? "One moment" : "Ask Ava for five"}
              </button>
              <p className="mt-2 text-[13px]">Uses a little AI credit. It replaces what&apos;s in the boxes.</p>
            </>
          )}
          <h3 className="mt-7 text-[1.5rem] font-medium text-ink">3. Try it as a trial Reel</h3>
          <ul className="mt-2 space-y-2 text-[14.5px]">
            <li>
              A <a href="https://creators.instagram.com/blog/instagram-trial-reels">trial Reel</a> goes to women who don&apos;t follow you first. If you can&apos;t see the option, your account may not have it yet.
            </li>
            <li>Turn off automatic sharing, so nothing reaches everyone until you say so.</li>
            <li>One at a time is plenty. Leave it three days before you judge it.</li>
          </ul>
        </div>

        <div>
          <h3 className="text-[1.5rem] font-medium text-ink">2. Open it for five women</h3>
          {search && (
            <p className="mt-3 rounded-[10px] bg-peachcream px-4 py-3 text-[14.5px] text-ink">
              She might search for <strong>{search}</strong>. Use those words where she can read them, in the first line of your caption.
            </p>
          )}
          <ul className="mt-2 divide-y divide-[rgb(188_0_7/0.2)]">
            {WAYS.map((w) => {
              const line = lines[w.id];
              const fix = line.trim() ? checkLine(line).notes.find((n) => !n.ok) : undefined;
              return (
                <li key={w.id} className="py-4">
                  <label htmlFor={`way-${w.id}`} className="block text-[15px] font-semibold text-ink">
                    {w.who}
                  </label>
                  <p className="mt-0.5 text-[13.5px]">
                    {w.shape} Like: {w.example}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <input id={`way-${w.id}`} className="input min-w-0 flex-1" maxLength={300} value={line} onChange={(e) => setLines((l) => ({ ...l, [w.id]: e.target.value }))} />
                    {canWrite && (
                      <button type="button" className="btn shrink-0" disabled={busy || !line.trim() || !post.trim()} onClick={() => run(startTestAction({ post, way: w.id, line }), "Counting from now. Come back in three days.")} aria-label={`I've posted the one for: ${w.who}`}>
                        I posted it
                      </button>
                    )}
                  </div>
                  {line.trim() && <p className="mt-1.5 text-[13.5px] font-semibold text-ink">{fix ? fix.text : "Ready to say out loud."}</p>}
                </li>
              );
            })}
          </ul>
          <p role="status" className="min-h-6 text-[14.5px] font-semibold text-ink">
            {said}
          </p>
        </div>
      </div>

      {tests.length > 0 && (
        <div className="mt-8">
          <h3 className="text-[1.5rem] font-medium text-ink">What happened</h3>
          <ul className="mt-3 grid gap-4 md:grid-cols-2">
            {tests.map((t) => (
              <Try key={t.id} t={t} all={tests} now={now} busy={busy} canWrite={canWrite} onSave={(r) => run(saveResultAction(t.id, r), "Saved.")} onDrop={() => run(dropTestAction(t.id), "Removed.")} />
            ))}
          </ul>
        </div>
      )}
      <Learning tests={tests} />
    </section>
  );
}

/** What the trials add up to, and what Ava does with it. */
function Learning({ tests }: { tests: Test[] }) {
  const scores = wayScores(tests);
  const lead = leaning(scores);
  const any = scores.some((s) => s.compared > 0);
  return (
    <div className="mt-8 grid gap-x-10 gap-y-5 rounded-[22px] bg-shell p-6 sm:p-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div>
        <h3 className="text-[1.5rem] font-medium text-ink">
          What Ava is <em>learning</em>
        </h3>
        <p className="mt-2 text-[14.5px]">
          {lead
            ? `"${lead.who}" is the opening women keep sending on. Ava now leans that way when it suits the subject, and still tries the others.`
            : any
              ? "It's too close to call, so Ava isn't favouring any of them yet."
              : "Nothing yet. Try the same post with two different openings, then add both sets of numbers."}
        </p>
        <p className="mt-2 text-[13px]">An opening has to win {LEAN_WINS === 2 ? "twice" : `${LEAN_WINS} times`} before Ava leans on it. Your brief always comes first.</p>
      </div>
      {any && (
        <ul className="divide-y divide-charcoal/15 self-center">
          {scores.map((s) => (
            <li key={s.id} className="flex items-baseline justify-between gap-4 py-2.5 text-[14.5px] text-ink">
              <span className={s.id === lead?.id ? "font-semibold text-deepred" : ""}>{s.who}</span>
              <span className="shrink-0 text-[13.5px] lining-nums">{s.compared ? `Did best ${s.wins} of ${s.compared}` : "Not compared yet"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Try({ t, all, now, busy, canWrite, onSave, onDrop }: { t: Test; all: Test[]; now: string; busy: boolean; canWrite: boolean; onSave: (r: { reach: number; shares: number; saves: number }) => void; onDrop: () => void }) {
  // The page's own clock on first paint, so a test started since then still reads as waiting.
  const s = testState(t, all, new Date(Math.max(Date.parse(now), Date.parse(t.postedAt))));
  const best = s.state === "read" && s.best;
  return (
    <li className={`rounded-[22px] p-5 text-[14.5px] ${best ? "bg-blush" : "bg-white ring-1 ring-inset ring-[rgb(188_0_7/0.2)]"}`}>
      <p className="font-serif text-[1.35rem] font-medium leading-snug text-ink">{t.line}</p>
      <p className="mt-1 text-[13px]">
        {WAYS.find((w) => w.id === t.way)?.who}. From: {t.post}
      </p>
      {s.state === "read" && (
        <p className="mt-3 text-ink">
          <strong className="lining-nums">{s.kept}</strong> sent or saved for every 1,000 women who saw it.
        </p>
      )}
      <p className="mt-2 font-semibold text-ink">{nextStep(s)}</p>
      {canWrite && s.state === "ready" && (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            onSave({ reach: Number(f.get("reach")), shares: Number(f.get("shares")), saves: Number(f.get("saves")) });
          }}
        >
          {["reach", "shares", "saves"].map((k) => (
            <label key={k} className="text-[13px] font-semibold text-ink">
              {k === "reach" ? "Accounts reached" : k[0].toUpperCase() + k.slice(1)}
              <input name={k} type="number" min={k === "reach" ? 1 : 0} step={1} required inputMode="numeric" className="input mt-1 block !w-28" />
            </label>
          ))}
          <button className="btn btn-primary" disabled={busy}>
            Save
          </button>
        </form>
      )}
      {canWrite && (
        <button type="button" className="mt-2 min-h-11 cursor-pointer text-[13.5px] font-semibold text-deepred underline underline-offset-4" disabled={busy} onClick={onDrop} aria-label={`Remove: ${t.line}`}>
          Remove
        </button>
      )}
    </li>
  );
}
