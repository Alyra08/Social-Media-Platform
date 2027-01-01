import type { Metadata } from "next";
import Link from "next/link";
import { Chevron } from "@/components/chevron";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { tidyParams } from "@/lib/design/editor-rules";
import { renderDesignSvg } from "@/lib/design/render";
import { ALWAYS, FIRST_FOUR, PARTS, SIGNATURE } from "@/lib/signature";
import { getSetting } from "@/lib/system";
import { startEpisodeAction } from "../create/actions";

export const metadata: Metadata = { title: "Signature series" };
export const dynamic = "force-dynamic";

export default async function SeriesPage() {
  const user = await requireUser("viewer");
  const guests = (await getSetting(await getDb(), "podcastGuests")).filter((g) => g.stage !== "Thinking of her" && g.stage !== "Asked");
  return (
    <div className="space-y-16">
      <PageHeader eyebrow="Signature series" title={SIGNATURE.name} emphasis="Her" description={SIGNATURE.line} />

      <p className="max-w-xl font-serif text-[1rem] font-medium leading-[1.3] text-ink">{SIGNATURE.about}</p>

      <section aria-labelledby="parts">
        <h2 id="parts" className="text-[2rem] text-ink sm:text-[2.5rem]">
          One woman, four <em>parts</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">One part a week. Ana is only an example, and each picture is where a real photo goes.</p>
        <ol className="mt-6 grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-4">
          {PARTS.map((p) => (
            <li key={p.n}>
              <span
                aria-hidden
                className="block overflow-hidden rounded-[18px] ring-1 ring-inset ring-[rgb(188_0_7/0.2)] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: renderDesignSvg({ format: "ig_portrait", params: tidyParams({ ...p.look, headline: p.hook("Ana"), emphasis: "Ana", label: `${SIGNATURE.name}, part ${p.n}`, headlineScale: 1.4, logoScale: 1, textDensity: 1 }) }) }}
              />
              <h3 className="mt-3 text-[1.5rem] font-medium leading-tight text-ink">
                <span className="lining-nums">{p.n}.</span> {p.name}
              </h3>
              <p className="mt-1.5 text-[14.5px]">{p.shape}</p>
              <p className="mt-2 text-[14.5px] text-ink">
                <strong>Ask her.</strong> {p.ask}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {user.role !== "viewer" && (
        <section aria-labelledby="start-title" className="feature rounded-[28px] p-6 sm:p-9">
          <h2 id="start-title" className="text-[2rem] text-ink sm:text-[2.4rem]">
            Start with <em>someone</em>
          </h2>
          <p className="mt-2 max-w-2xl text-[15px]">This makes all four drafts with their covers, and puts them on your planner a week apart at 7 pm. You fill in her words. Nothing goes out until you approve it.</p>
          <form action={startEpisodeAction} className="mt-5 grid gap-3 rounded-[22px] bg-white p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
            <label className="text-[14.5px] font-semibold text-ink">
              Her first name
              <input name="her" required maxLength={30} list="series-guests" className="input mt-1" />
              <datalist id="series-guests">
                {guests.map((g) => (
                  <option key={g.id} value={g.name.split(/\s+/)[0]} />
                ))}
              </datalist>
            </label>
            <label className="text-[14.5px] font-semibold text-ink">
              Day of part one
              <input type="date" name="day" className="input mt-1" />
            </label>
            <button className="btn btn-primary mb-1.5">Make the four drafts</button>
            <label className="flex items-start gap-3 text-[14.5px] sm:col-span-full">
              <input type="checkbox" name="yes" required className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-signal)]" />
              She&apos;s said yes, and she&apos;ll see each part before it goes out.
            </label>
          </form>
          <p className="mt-3 text-[13.5px]">Leave the day empty to decide later.</p>
        </section>
      )}

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="always">
          <h2 id="always" className="text-[2rem] text-ink sm:text-[2.4rem]">
            What never <em>changes</em>
          </h2>
          <p className="mt-2 text-[15px]">These are what make it yours, even with the name covered up.</p>
          <ul className="mt-5 space-y-4 text-[15px]">
            {ALWAYS.map(([t, d]) => (
              <li key={t}>
                <strong className="block text-ink">{t}</strong>
                {d}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="first-four">
          <h2 id="first-four" className="text-[2rem] text-ink sm:text-[2.4rem]">
            Your first <em>four</em>
          </h2>
          <p className="mt-2 text-[15px]">Try these before you decide whether it&apos;s working.</p>
          <ol className="mt-5 space-y-4 text-[15px]">
            {FIRST_FOUR.map(([t, d]) => (
              <li key={t}>
                <strong className="block text-ink">{t}</strong>
                {d}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-[22px] bg-peachcream p-6 sm:p-7">
        <p className="max-w-2xl text-[15px] text-ink">The podcast is the long version of this. Once four women have been on your feed, you&apos;ll know who you want to spend forty minutes with.</p>
        <Link href="/podcast" className="btn no-underline">
          Your podcast <Chevron />
        </Link>
      </section>
    </div>
  );
}
