import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getSetting } from "@/lib/system";
import { ANSWER, FIRST_CAMPAIGN, NEVER_PAY, PAY_FOR, RULES, STEPS, WIDEN_FACT } from "@/lib/widen-plan";
import { AdWords, Cost, Ready, Trials } from "./tools";

export const metadata: Metadata = { title: "Widen the circle" };
export const dynamic = "force-dynamic";

const TINT = ["bg-shell", "bg-candy", "bg-peachcream"];

export default async function WidenPage() {
  const user = await requireUser("viewer");
  const canEdit = user.role !== "viewer";
  const db = await getDb();
  const [ticked, trials, out] = await Promise.all([getSetting(db, "adReady"), getSetting(db, "adTrials"), db.$count(posts, and(eq(posts.status, "published"), eq(posts.isDemo, false)))]);
  return (
    <div className="space-y-16">
      <PageHeader eyebrow="Paid reach" title="Widen the circle" emphasis="circle" description="Whether to pay for ads, when, and how to try one without wasting your money." />

      <section aria-labelledby="answer" className="feature rounded-[28px] p-4 sm:p-9">
        <div className="px-2 pb-7 pt-3 sm:px-0 sm:pt-0">
          <p className="label text-deepred">Does SBF need paid ads?</p>
          <h2 id="answer" className="mt-2 text-[2.4rem] leading-tight text-ink sm:text-[3.2rem]">
            Not yet. <em>Then small</em>
          </h2>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink">{ANSWER.long}</p>
          <p className="mt-3 max-w-2xl text-[13.5px]">
            {WIDEN_FACT.text}{" "}
            <a href={WIDEN_FACT.href} target="_blank" rel="noreferrer noopener" className="text-ink underline underline-offset-4">
              {WIDEN_FACT.source}
            </a>
          </p>
        </div>
        <Ready ticked={ticked} out={out} canEdit={canEdit} />
      </section>

      <section aria-labelledby="steps">
        <h2 id="steps" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Three <em>small steps</em>
        </h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.name} className={`rounded-[22px] p-5 sm:p-6 ${TINT[i]}`}>
              <span aria-hidden className="font-serif text-[2.6rem] font-medium leading-none text-deepred lining-nums">{i + 1}</span>
              <h3 className="mt-2 text-[1.6rem] font-medium leading-tight text-ink">{s.name}</h3>
              <p className="mt-1 text-[13.5px] font-semibold text-ink">{s.when}</p>
              <p className="mt-2 text-[14.5px]">{s.what}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="first" aria-labelledby="first-title" className="scroll-mt-6">
        <p className="label text-deepred">Planned for 8 January</p>
        <h2 id="first-title" className="mt-2 text-[2rem] text-ink sm:text-[2.5rem]">
          Your first <em>small campaign</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">{FIRST_CAMPAIGN.text}</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="text-[1.5rem] font-medium text-ink">What to choose in Ads Manager</h3>
            <dl className="mt-3 divide-y divide-[rgb(188_0_7/0.2)] text-[14.5px]">
              {FIRST_CAMPAIGN.settings.map(([t, d]) => (
                <div key={t} className="grid gap-x-5 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <dt className="font-bold text-ink">{t}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="space-y-4">
            {FIRST_CAMPAIGN.ads.map((a, i) => (
              <article key={a.name} className={`rounded-[22px] p-5 sm:p-6 ${TINT[i]}`}>
                <p className="label text-deepred">{a.name}</p>
                <p className="mt-2 font-serif text-[1.5rem] font-medium leading-tight text-ink">{a.on}</p>
                <p className="mt-2 text-[14.5px]">{a.words}</p>
                <p className="mt-2 text-[14px] font-bold text-ink">Button: Visit Instagram profile</p>
              </article>
            ))}
          </div>
        </div>
        <h3 className="mt-8 text-[1.5rem] font-medium text-ink">After seven days</h3>
        <p className="mt-1 max-w-2xl text-[14.5px]">Write down your follower number before you start. Divide what you spent by the followers you gained. These cut-offs are a starting point, not an industry rule.</p>
        <ul className="mt-4 grid gap-4 text-[14.5px] md:grid-cols-3">
          {FIRST_CAMPAIGN.judge.map(([t, d]) => (
            <li key={t}>
              <strong className="block text-ink">{t}</strong>
              {d}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="before">
        <h2 id="before" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Before you <em>pay</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">SBF talks about real life, and ads have stricter rules than posts. Check the words and the cost here first.</p>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <AdWords />
          <Cost />
        </div>
        <ul className="mt-6 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
          {RULES.map((r) => (
            <li key={r.title} className="grid gap-1 py-4 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-8">
              <h3 className="font-serif text-[1.35rem] font-medium leading-snug text-ink">{r.title}</h3>
              <p className="text-[14.5px]">
                {r.text}{" "}
                <a href={r.href} target="_blank" rel="noreferrer noopener" className="text-ink underline underline-offset-4">
                  {r.source}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        {([["Worth", "paying for", PAY_FOR], ["Never", "pay for", NEVER_PAY]] as const).map(([a, b, list]) => (
          <section key={a}>
            <h2 className="text-[2rem] text-ink sm:text-[2.4rem]">
              {a} <em>{b}</em>
            </h2>
            <ul className="mt-5 space-y-4 text-[15px]">
              {list.map(([t, d]) => (
                <li key={t}>
                  <strong className="block text-ink">{t}</strong>
                  {d}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section aria-labelledby="tried">
        <h2 id="tried" className="text-[2rem] text-ink sm:text-[2.5rem]">
          What you&apos;ve <em>tried</em>
        </h2>
        <p className="mb-6 mt-2 max-w-2xl text-[15px]">Type in what Instagram shows you when the ad ends. Judge each one against your own last one, not against anybody else&apos;s.</p>
        <Trials trials={trials} canEdit={canEdit} />
      </section>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-[22px] bg-peachcream p-6 sm:p-7">
        <p className="max-w-2xl text-[15px] text-ink">The studio can&apos;t spend your money. You always pay inside Instagram or Facebook yourself. Once your ad account is plugged in, the results come through to Analytics.</p>
        <Link href="/analytics#paid" className="btn no-underline">
          See ad results <Chevron />
        </Link>
      </section>
    </div>
  );
}
