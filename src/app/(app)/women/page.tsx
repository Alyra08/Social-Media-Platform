import type { Metadata } from "next";
import { Chevron } from "@/components/chevron";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { FIELDS, PARTS_OF_WORLD, WOMEN, WOMEN_CHECKED, womanOfTheWeek } from "@/lib/women";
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
  return (
    <div className="space-y-14">
      <PageHeader
        eyebrow="Women to know"
        title="She went first, so others could follow"
        emphasis="so others could follow"
        description={`${WOMEN.length} women standing up for women's rights, across ${FIELDS.length} fields and every part of the world. Who they are, what they're for, and what SBF can learn from each one.`}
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
