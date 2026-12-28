import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getProfileDone } from "@/lib/profile";
import { APP_SETTINGS, PROFILE_CHECKS, SEARCH_WORDS, SENTENCES, WORD_PLACES } from "@/lib/profile-checks";
import { toggleProfileAction } from "./actions";
import { BioCheck } from "./bio";

export const metadata: Metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser("viewer");
  const canEdit = user.role !== "viewer";
  const done = new Set(await getProfileDone(await getDb()));
  const next = PROFILE_CHECKS.find((c) => !done.has(c.id));

  return (
    <div className="space-y-20">
      <PageHeader eyebrow="Publish" title="Her first ten seconds." emphasis="ten seconds" description="What a woman sees when she taps your name on Instagram, in the order worth fixing." />

      <section aria-labelledby="checks">
        <h2 id="checks" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Twelve things <em>she notices</em>
        </h2>
        <p className="mt-2 text-[15.5px]" role="status">
          {next ? (
            <>
              {done.size} of {PROFILE_CHECKS.length} done. Next: <strong className="text-ink">{next.name.toLowerCase()}</strong>.
            </>
          ) : (
            "All twelve done. Look again when something changes."
          )}
        </p>
        <ul className="mt-6 grid gap-x-12 md:grid-cols-2">
          {PROFILE_CHECKS.map((c) => {
            const on = done.has(c.id);
            return (
              <li key={c.id} className="flex items-start gap-2 border-b border-[rgb(188_0_7/0.2)] py-4">
                <form action={toggleProfileAction.bind(null, c.id, !on)}>
                  <button role="checkbox" aria-checked={on} aria-label={c.name} disabled={!canEdit} className="flex h-11 w-11 cursor-pointer items-center justify-center disabled:cursor-default">
                    <span aria-hidden className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-signal text-[13px] font-bold ${on ? "bg-signal text-white" : "bg-white"}`}>
                      {on ? "✓" : ""}
                    </span>
                  </button>
                </form>
                <div className="min-w-0 flex-1 pt-1.5">
                  <p className="font-serif text-[1.4rem] font-medium leading-snug text-ink">{c.name}</p>
                  <p className="mt-1 text-[14.5px] leading-relaxed">{c.good}</p>
                  {c.href && (
                    <Link href={c.href} className="inline-flex min-h-11 items-center text-[14px] font-bold">
                      {c.link}
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="sentence" aria-labelledby="sentence-title" className="scroll-mt-6">
        <h2 id="sentence-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          One sentence <em>that says it</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Four drafts from your brief. I&apos;d use the first in your bio and pin the second. Your tagline stays as it is.</p>
        <ul className="mt-6 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
          {SENTENCES.map((s) => (
            <li key={s.text} className="grid gap-x-12 gap-y-2 py-5 lg:grid-cols-2">
              <span className="font-serif text-[1.55rem] font-medium leading-snug text-ink">{s.text}</span>
              <span className="text-[14.5px] leading-relaxed">
                {s.good} {s.less}
                <strong className="mt-1 block text-ink">{s.use}</strong>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bio-title">
        <h2 id="bio-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Check <em>your bio</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Write it to one woman. She should know within a line that it&apos;s for her.</p>
        <BioCheck />
      </section>

      <section id="settings" aria-labelledby="settings-title" className="scroll-mt-6">
        <h2 id="settings-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Five settings, <em>five minutes</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">These live inside Instagram, so change them there. Names and places move about, so search the settings if you can&apos;t see one.</p>
        <ul className="mt-6 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
          {APP_SETTINGS.map((s) => (
            <li key={s.name} className="grid gap-x-10 gap-y-1 py-4 text-[15px] md:grid-cols-[17rem_minmax(0,1fr)_14rem]">
              <span>
                <strong className="block text-ink">{s.name}</strong>
                <span className="font-bold text-deepred">{s.set}</span>
              </span>
              <span>{s.why}</span>
              <span className="text-[14px]">{s.where}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="words" aria-labelledby="words-title" className="scroll-mt-6">
        <h2 id="words-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Words <em>she&apos;d search</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Ideas to try, not search figures. Type each one into Instagram, and keep the ones that bring up posts like yours.</p>
        <div className="mt-6 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <ul className="divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
            {SEARCH_WORDS.map((w) => (
              <li key={w.words} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
                <span className="font-serif text-[1.3rem] font-medium leading-snug text-ink">{w.words}</span>
                <span className="text-[14px]">{w.subject}</span>
              </li>
            ))}
          </ul>
          <div>
            <h3 className="mb-4">Where they go</h3>
            <dl className="space-y-4 text-[14.5px] leading-relaxed">
              {WORD_PLACES.map((p) => (
                <div key={p.name}>
                  <dt className="text-[15.5px] font-bold text-ink">{p.name}</dt>
                  <dd>{p.how}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[14.5px]">One phrase a post is enough. If it sounds odd out loud, leave it out.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
