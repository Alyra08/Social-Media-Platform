import type { Metadata } from "next";
import { Chevron } from "@/components/chevron";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { FIELDS, LEADERS_FACT, PARTS_OF_WORLD, WOMEN, WOMEN_CHECKED, womanOfTheWeek } from "@/lib/women";
import { Directory } from "./directory";

export const metadata: Metadata = { title: "Women to know" };
export const dynamic = "force-dynamic";

const BEFORE = [
  ["Check her first.", "Roles and news change. Read something from this week before you post about her."],
  ["Use her own words.", "Link to where she said it. Never write a quote for her."],
  ["Ask before using a photo.", "Someone took it and someone owns it. A type-only post works just as well."],
  ["Don't imply she's with SBF.", "You admire her. That isn't the same as her endorsing you."],
];

export default async function WomenPage() {
  await requireUser("viewer");
  const w = womanOfTheWeek(new Date());
  const leaders = WOMEN.filter((x) => x.field === "Leadership");
  return (
    <div className="space-y-14">
      <PageHeader
        eyebrow="Women to know"
        title="She went first, so others could follow"
        emphasis="so others could follow"
        description={`${WOMEN.length} women who lead and stand up for other women, across ${FIELDS.length} fields and every part of the world. Who they are, what they're for, and what SBF can learn from each one.`}
      />

      <section aria-labelledby="week" className="grid gap-8 rounded-[28px] bg-blush p-7 sm:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <p className="label text-deepred">This week, get to know</p>
          <h2 id="week" className="mt-3 text-[2.4rem] leading-[1.05] text-ink sm:text-[3.2rem]">
            {w.name}
          </h2>
          <p className="mt-2 text-[14px] text-ink">
            {w.country} · {w.field}
          </p>
          <p className="mt-5 text-[16px] text-ink">{w.about}</p>
          <a href={w.source} target="_blank" rel="noreferrer" className="btn mt-6 whitespace-nowrap no-underline">
            Read more about her <Chevron />
          </a>
        </div>
        <dl className="space-y-5 self-center rounded-[22px] bg-white p-6 text-[15px]">
          <div>
            <dt className="font-semibold text-deepred">What makes her unique</dt>
            <dd className="mt-1">{w.unique}</dd>
          </div>
          <div>
            <dt className="font-semibold text-deepred">What SBF can learn</dt>
            <dd className="mt-1">{w.sbf}</dd>
          </div>
          {w.note && (
            <div>
              <dt className="font-semibold text-deepred">Before you post</dt>
              <dd className="mt-1">{w.note}</dd>
            </div>
          )}
        </dl>
      </section>

      <section id="leaders" aria-labelledby="leaders-title" className="scroll-mt-6">
        <h2 id="leaders-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Women who <em>lead</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Women running countries, companies, banks and an army. Choose a name to read about her.</p>
        <ul className="mt-6 flex flex-wrap items-center gap-y-3 border-y border-[rgb(188_0_7/0.2)] py-6">
          {leaders.map((l, i) => (
            <li key={l.id} className="flex items-center">
              <a href={`#${l.id}`} className="inline-flex min-h-8 items-center font-serif text-[1.4rem] font-normal leading-none text-ink no-underline hover:text-deepred hover:italic">
                {l.name}
              </a>
              {i < leaders.length - 1 && (
                <span aria-hidden className="mx-4 text-[13px] text-hot">
                  ✦
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-3xl font-serif text-[1.35rem] leading-snug text-deepred">{LEADERS_FACT.text}</p>
        <p className="mt-1 text-[13px]">
          <a href={LEADERS_FACT.href} target="_blank" rel="noreferrer">
            {LEADERS_FACT.source}
          </a>
        </p>
      </section>

      <Directory women={WOMEN} fields={[...FIELDS]} regions={[...PARTS_OF_WORLD]} />

      <section aria-labelledby="before">
        <h2 id="before" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Before you <em>share her</em>
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BEFORE.map(([t, d]) => (
            <li key={t} className="rounded-[22px] bg-peachcream p-5 text-[14.5px] text-ink">
              <strong className="block">{t}</strong>
              <span className="mt-1 block">{d}</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[13px]">Checked on the web on {WOMEN_CHECKED}. This isn&apos;t a ranking, and it will never be complete.</p>
      </section>
    </div>
  );
}
