import type { Metadata } from "next";
import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { CopyButton } from "@/components/copy-button";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { getBrandDeals, steadyWeeks } from "@/lib/brand-deals";
import { BRAND_GROUPS, BRANDS, DEAL_STEPS, DEALS_CHECKED, HONEST, NOT_YET, READY_WORDS, RIGHT_FOR_US, TAG_RULES, TAGS } from "@/lib/brand-deals-start";
import { StagePicker, YourBrands } from "./tools";

export const metadata: Metadata = { title: "Brand Deals" };
export const dynamic = "force-dynamic";

const H2 = "text-[2rem] text-ink sm:text-[2.5rem]";

export default async function BrandDealsPage() {
  const user = await requireUser("viewer");
  const db = await getDb();
  const [deals, weeks] = await Promise.all([getBrandDeals(db), steadyWeeks(db)]);
  const canEdit = user.role !== "viewer";
  const steady = weeks.filter((n) => n >= 3).length;

  return (
    <div className="space-y-16">
      <PageHeader eyebrow="Brand Deals" title="Connection over profit, every single time" emphasis="every single time" description="Paid work with brands you'd tell a friend about, so this can one day be your full-time job without changing what it's for." />

      <section aria-labelledby="why" className="rounded-[28px] bg-blush p-7 sm:p-10">
        <p className="label text-deepred">Why you&apos;re doing this</p>
        <h2 id="why" className="mt-3 max-w-3xl text-[2.2rem] leading-[1.08] text-ink sm:text-[3rem]">
          If you had one superpower, it would be <em>to heal people</em>
        </h2>
        <p className="mt-4 max-w-2xl text-[16px] text-ink">
          You feel your way through life, you love hard, and there&apos;s plenty to share. A brand is welcome here if it helps you do more of that. If it gets in the way, the answer is no, whatever it pays.
        </p>
      </section>

      <section aria-labelledby="order">
        <h2 id="order" className={H2}>
          In <em>this order</em>
        </h2>
        <ol className="mt-7 grid gap-x-10 gap-y-9 sm:grid-cols-2 xl:grid-cols-4">
          {DEAL_STEPS.map((s, i) => (
            <li key={s.id} className="flex flex-col items-start">
              <span aria-hidden className="font-serif text-[1.6rem] leading-none text-hot lining-nums">{i + 1}</span>
              <strong className="mt-2 block font-serif text-[1.45rem] font-medium leading-tight text-ink">{s.name}</strong>
              <span className="mt-2 block text-[14.5px] leading-relaxed">{s.what}</span>
              {s.id === "post" && (
                <span className="mt-3 block w-full rounded-[10px] bg-shell px-4 py-3 text-[14px] text-ink">
                  {steady === 4 ? "Three or more posts out in each of the last four weeks. You're ready to apply." : `${steady} of the last 4 weeks had three or more posts out. Aim for all four before you apply.`}
                </span>
              )}
              <Link href={s.href} className="mt-3 inline-flex min-h-9 items-center gap-1 text-[14px] text-deepred">
                {s.link} <Chevron />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="right" className="rounded-[28px] bg-shell p-7 sm:p-10">
        <h2 id="right" className={H2}>
          Is it right <em>for us</em>
        </h2>
        <p className="mt-2 text-[15.5px]">Six questions before you say yes. One no is enough to pass.</p>
        <ol className="mt-6 grid gap-x-12 sm:grid-cols-2">
          {RIGHT_FOR_US.map((q) => (
            <li key={q} className="flex gap-3 border-t border-[rgb(188_0_7/0.2)] py-4 text-[15.5px] text-ink">
              <span aria-hidden className="text-hot">✦</span>
              {q}
            </li>
          ))}
        </ol>
      </section>

      <section id="yours" aria-labelledby="yours-title" className="scroll-mt-6">
        <h2 id="yours-title" className={`${H2} mb-6`}>
          Brands you <em>already love</em>
        </h2>
        <YourBrands own={deals.own} stages={deals.stages} canEdit={canEdit} />
      </section>

      <section id="brands" aria-labelledby="brands-title" className="scroll-mt-6">
        <h2 id="brands-title" className={H2}>
          Worth <em>a look</em>
        </h2>
        <p className="mt-2 max-w-3xl text-[15.5px]">Read on each brand&apos;s own website on {DEALS_CHECKED}. Terms change, so check again on the day. Being here means it could fit. It isn&apos;t a promise that they&apos;ll say yes.</p>
        {BRAND_GROUPS.map((g) => (
          <div key={g.name} className="mt-10">
            <h3 className="text-[1.6rem]">{g.name}</h3>
            <p className="mt-1 text-[14.5px]">{g.note}</p>
            <ul className="mt-5 grid gap-4 lg:grid-cols-2">
              {BRANDS.filter((b) => b.group === g.name).map((b) => (
                <li key={b.id} className="card flex flex-col gap-3">
                  <div>
                    <h4 className="font-serif text-[1.5rem] font-medium leading-tight text-ink">{b.name}</h4>
                    <p className="mt-1 text-[13.5px]">{b.what}</p>
                  </div>
                  <p className="text-[15px] text-ink">{b.fit}</p>
                  <p className="text-[14.5px]">{b.offer}</p>
                  <p className="rounded-[10px] bg-shell px-4 py-3 text-[14.5px] text-ink">
                    <strong className="block text-[13px] text-deepred">Ask first</strong>
                    {b.ask}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
                    <a href={b.href} target="_blank" rel="noreferrer" className="btn btn-primary no-underline" aria-label={`${b.button}: ${b.name}, opens in a new tab`}>
                      {b.button} <Chevron />
                    </a>
                    <StagePicker id={b.id} name={b.name} stage={deals.stages[b.id]} canEdit={canEdit} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <details className="mt-8">
          <summary className="cursor-pointer text-[15px] text-deepred">Three we looked at and left out</summary>
          <ul className="mt-4 grid gap-5 text-[14.5px] sm:grid-cols-3">
            {NOT_YET.map((n) => (
              <li key={n.name}>
                <a href={n.href} target="_blank" rel="noreferrer" className="font-serif text-[1.25rem]">
                  {n.name}
                </a>
                <span className="mt-1 block">{n.why}</span>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section id="tags" aria-labelledby="tags-title" className="scroll-mt-6">
        <h2 id="tags-title" className={H2}>
          So brands <em>can find you</em>
        </h2>
        <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {TAGS.map((t) => (
              <li key={t.tag} className="border-t border-[rgb(188_0_7/0.2)] py-4">
                <CopyButton text={t.tag} className="btn border-hot! text-hot! hover:bg-hot! hover:text-white!">
                  {t.tag}
                </CopyButton>
                <p className="mt-2 text-[14px]">{t.when}</p>
              </li>
            ))}
          </ul>
          <ul className="space-y-3 self-start rounded-[22px] bg-shell p-6 text-[14.5px] text-ink">
            {TAG_RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="words" aria-labelledby="words-title" className="scroll-mt-6">
        <h2 id="words-title" className={H2}>
          Words to <em>make your own</em>
        </h2>
        <p className="mt-2 text-[15.5px]">Fill in anything in [brackets] first. Use an SBF email rather than your personal one, because everyone can see it.</p>
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {READY_WORDS.map((w) => (
            <li key={w.id} className="card flex flex-col items-start gap-3">
              <h3 className="text-[1.35rem]">{w.name}</h3>
              <p className="whitespace-pre-line text-[14.5px]">{w.text}</p>
              <CopyButton text={w.text} className="btn mt-auto">
                Copy
              </CopyButton>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="honest">
        <h2 id="honest" className={H2}>
          Keeping it <em>honest</em>
        </h2>
        <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
          {HONEST.map((h) => (
            <li key={h.name}>
              <strong className="block font-serif text-[1.4rem] font-medium leading-tight text-deepred">{h.name}</strong>
              <span className="mt-2 block text-[14.5px] leading-relaxed">{h.what}</span>
              {h.href && (
                <a href={h.href} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-9 items-center gap-1 text-[14px]">
                  {h.link} <Chevron />
                </a>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[13px]">General information, not legal or tax advice. When a brand writes to you, the message lands in your <Link href="/inbox">Community inbox</Link>.</p>
      </section>
    </div>
  );
}
