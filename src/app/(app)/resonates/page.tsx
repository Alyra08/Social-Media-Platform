import type { Metadata } from "next";
import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { getEntries } from "@/lib/resonates-store";
import { CHECKED, CONTINENTS, LEFT, MAKE, postCount, views, WORKS } from "@/lib/resonates-study";
import { nowMs } from "@/lib/time";
import { Record } from "./record";

export const metadata: Metadata = { title: "What resonates" };
export const dynamic = "force-dynamic";

const H2 = "text-[2rem] text-ink sm:text-[2.5rem]";

export default async function ResonatesPage() {
  const user = await requireUser("viewer");
  const entries = await getEntries(await getDb());
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Brisbane" }).format(new Date(nowMs()));
  const accounts = CONTINENTS.flatMap((c) => c.accounts);
  return (
    <div className="space-y-16">
      <div>
        <PageHeader eyebrow="What resonates" title="What women stop for" emphasis="stop for" description={`${accounts.length} accounts on six continents, and ${postCount} of their most watched videos. What they have in common, what to leave alone, and your own version of each.`} />
        <nav aria-label="On this page" className="mt-5 flex flex-wrap gap-2">
          {[["#works", "What works"], ["#make", "Make it yours"], ["#record", "Your record"], ["#accounts", "The accounts"]].map(([href, label]) => (
            <a key={href} href={href} className="btn btn-sm">
              {label}
            </a>
          ))}
        </nav>
      </div>

      <section id="works" aria-labelledby="works-title" className="scroll-mt-6">
        <h2 id="works-title" className={H2}>
          What <em>works</em>
        </h2>
        <ol className="mt-6 grid gap-x-12 md:grid-cols-2">
          {WORKS.map((p, i) => (
            <li key={p.name} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 border-b border-[rgb(188_0_7/0.2)] py-5">
              <span aria-hidden className="font-serif text-[1.35rem] font-medium leading-snug text-deepred lining-nums">
                {i + 1}
              </span>
              <div>
                <h3 className="text-[1.35rem] font-medium leading-snug text-ink">{p.name}</h3>
                <p className="mt-1 text-[14.5px]">{p.what}</p>
                <ul className="mt-2 space-y-1 text-[13.5px]">
                  {p.seen.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noreferrer">
                        {s.who}
                      </a>
                      , {s.what}, <span className="lining-nums">{views(s.views)} views</span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 rounded-[22px] bg-shell p-6 sm:p-7">
          <h3 className="text-[1.5rem] font-medium text-ink">What to leave alone</h3>
          <ul className="mt-3 grid gap-x-10 gap-y-3 text-[14.5px] md:grid-cols-2">
            {LEFT.map((l) => (
              <li key={l.name}>
                <strong className="text-ink">{l.name}.</strong> {l.why}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="make" aria-labelledby="make-title" className="scroll-mt-6">
        <h2 id="make-title" className={H2}>
          Make it <em>yours</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Twelve posts in SBF&apos;s words. Each takes the reason a video worked and leaves the video with the woman who made it. Fill in anything in [brackets] yourself.</p>
        <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {MAKE.map((m) => (
            <li key={m.hook} className="flex flex-col rounded-[22px] bg-white p-6 ring-1 ring-inset ring-blush">
              <p className="text-[13px] font-semibold text-deepred">{m.label}</p>
              <h3 className="mt-1 text-[1.5rem] font-medium leading-snug text-ink">{m.hook}</h3>
              <p className="mt-3 text-[14.5px]">
                <strong className="text-ink">{m.shape}.</strong> {m.make}
              </p>
              <p className="mt-3 text-[14.5px] text-ink">
                <strong>Caption starts:</strong> {m.search}
              </p>
              <p className="mt-auto pt-3 text-[13.5px]">{m.why}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[15px]">
          Write it in <Link href="/reels">Reels and Stories</Link>, or <Link href="/create">design it</Link>. If one lands, <Link href="/reels#again">say it again</Link> with a new first line.
        </p>
        <details className="mt-5 rounded-[22px] bg-shell p-5 text-[14.5px]">
          <summary className="cursor-pointer font-bold text-ink">Before you repost someone&apos;s work</summary>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>Ask first, in a message, and wait for a yes. Crediting her isn&apos;t the same as asking.</li>
            <li>Say where you&apos;ll use it and for how long. Keep a screenshot of her answer.</li>
            <li>Tag her in the first line, and never crop out her name.</li>
            <li>Instagram&apos;s own Repost and Share to Story buttons keep the post hers. Those need no message.</li>
          </ol>
          <p className="mt-3 rounded-[10px] bg-white px-4 py-3 text-ink">Hi [name], your post about [subject] stayed with me. I run Simply Being Female, a community for women. Could I share it on our page, with your name on it and a link back to you? It&apos;s completely fine to say no.</p>
        </details>
      </section>

      <Record entries={entries} canWrite={user.role !== "viewer"} today={today} />

      <section id="accounts" aria-labelledby="accounts-title" className="scroll-mt-6">
        <h2 id="accounts-title" className={H2}>
          Ten accounts on <em>each continent</em>
        </h2>
        <p className="mt-2 max-w-3xl text-[15.5px]">Looked up on {CHECKED}. Chosen because they speak to the women SBF speaks to. Who follows an account is private, so that part is a judgement. Views are from YouTube, the one place everyone can sort by most watched. Saves and shares are private there, so none are shown, and some views may have been paid for. The lessons come from titles, subjects and numbers. Two lists are partial: Se Regalan Dudas shows short videos only, and Natalia Valdebenito&apos;s channel is small.</p>
        <div className="mt-6 space-y-10">
          {CONTINENTS.map((c) => (
            <div key={c.name}>
              <h3 className="text-[1.5rem] font-medium text-ink">{c.name}</h3>
              <p className="mt-1 max-w-3xl text-[14.5px]">{c.note}</p>
              <ul className="mt-3 gap-3 md:columns-2">
                {c.accounts.map((a) => (
                  <li key={a.url} className="mb-3 break-inside-avoid rounded-[14px] bg-white ring-1 ring-inset ring-blush">
                    <details className="group">
                      <summary className="flex min-h-11 cursor-pointer list-none items-start justify-between gap-3 p-4 text-[14.5px] [&::-webkit-details-marker]:hidden">
                        <span>
                          <strong className="text-ink">{a.name}</strong>
                          <span className="block text-[13.5px]">
                            {a.place}. {a.why}
                          </span>
                          <span className="mt-1 block text-[13.5px] text-ink lining-nums">{views(a.followers)} subscribers</span>
                        </span>
                        <span className="mt-1 shrink-0 text-deepred transition-transform group-open:rotate-180">
                          <Chevron to="down" />
                        </span>
                      </summary>
                      <div className="px-4 pb-4 text-[14px]">
                        <ol className="divide-y divide-[rgb(188_0_7/0.2)]">
                          {a.posts.map((p) => (
                            <li key={p.url} className="flex items-baseline justify-between gap-4 py-2">
                              <a href={p.url} target="_blank" rel="noreferrer" className="min-w-0 break-words">
                                {p.title}
                              </a>
                              <span className="shrink-0 text-[13px] text-ink lining-nums">{views(p.views)}</span>
                            </li>
                          ))}
                        </ol>
                        <p className="mt-2">
                          <a href={a.url} target="_blank" rel="noreferrer" className="font-bold">
                            Open {a.name}
                          </a>
                        </p>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
