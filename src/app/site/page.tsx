import Link from "next/link";
import { getDb } from "@/db";
import { publishedArticles } from "@/lib/website";
import { upcomingEvents } from "@/lib/events";
import { ArticleCard, SignupForm, eventWhen } from "@/components/site";

export const dynamic = "force-dynamic";

/** Outside in: each ring of the welcome arch. */
const RINGS = ["bg-signal", "bg-hot", "bg-rose", "bg-blush", "bg-gold"];

/** The brand pillars, each with its own colour inside its light tint, at half strength. */
const PILLARS = [
  { name: "Strong", line: "We take a stand and hold it.", solid: "bg-signal", light: "bg-redmist/50" },
  { name: "Empowering", line: "Tools and permission, not lectures.", solid: "bg-gold", light: "bg-peachcream/50" },
  { name: "Progressive", line: "Forward on pay, health, work and equality.", solid: "bg-tangerine", light: "bg-peach/50" },
  { name: "Supportive", line: "Nobody does this alone.", solid: "bg-rose", light: "bg-candy/50" },
  { name: "Intelligent", line: "Substance over slogans.", solid: "bg-blush", light: "bg-shell/50" },
  { name: "Fierce", line: "Bold, a little sassy, always kind.", solid: "bg-hot", light: "bg-rosemist/50" },
];

const POSTER_BTN = "inline-flex min-h-13 items-center rounded-[14px] px-6 font-poster text-[1.3rem] uppercase leading-none no-underline transition-transform hover:-translate-y-0.5 motion-reduce:transform-none";

export default async function SiteHome({ searchParams }: { searchParams: Promise<{ signup?: string }> }) {
  const { signup } = await searchParams;
  const db = await getDb();
  const [latest, upcoming] = await Promise.all([publishedArticles(db, { limit: 7 }), upcomingEvents(db, 3)]);
  const [lead, ...rest] = latest;
  // The second button only appears when there is something behind it.
  const second = upcoming.length ? { href: "/site/events", label: "See dates" } : lead ? { href: "/site/articles", label: "Read the stories" } : null;

  const welcome = (
    <div className="flex min-h-[27rem] flex-col items-center justify-end rounded-t-full bg-white px-4 pb-12 pt-28 text-center sm:min-h-[34rem] sm:px-16 sm:pb-16">
      <h1 className="text-balance text-[clamp(2.5rem,6vw,4.9rem)] leading-[0.95]">
        Come as you are. <em className="block text-blush!">Leave louder.</em>
      </h1>
      <p className="mt-5 max-w-md text-balance text-[17px]">Honest talk about being a woman, with women who&apos;ve got your back.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <a href="#sunday" className={`${POSTER_BTN} bg-signal text-white hover:text-white`}>
          Get the Sunday note
        </a>
        {second && (
          <Link href={second.href} className={`${POSTER_BTN} bg-redmist text-signal hover:text-signal`}>
            {second.label}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-20 sm:space-y-24">
      <section>
        {RINGS.reduceRight(
          (inside, colour) => (
            <div key={colour} className={`rounded-t-full px-[2.6%] pt-[2.6%] sm:px-[3.4%] sm:pt-[3.4%] ${colour}`}>
              {inside}
            </div>
          ),
          welcome,
        )}
      </section>

      <section aria-labelledby="stand-for">
        <h2 id="stand-for" className="text-center text-[2.4rem] sm:text-[3.2rem]">
          What we <em>stand for</em>.
        </h2>
        <ul className="mt-12 grid grid-cols-3 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:gap-x-10">
          {PILLARS.map((p) => (
            <li key={p.name}>
              <div aria-hidden className={`flex h-14 items-end justify-center rounded-t-full sm:h-28 lg:h-32 ${p.light}`}>
                <div className={`h-[62%] w-[52%] rounded-t-full ${p.solid}`} />
              </div>
              <h3 className="mt-4 text-[1.15rem] sm:mt-5 sm:text-[1.9rem]">{p.name}</h3>
              <p className="mt-1 text-[14px] sm:text-[16px]">{p.line}</p>
            </li>
          ))}
        </ul>
      </section>

      {lead && (
        <section aria-labelledby="latest">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="latest" className="text-[2.2rem] sm:text-[2.8rem]">
              The latest.
            </h2>
            <Link href="/site/articles" className="btn btn-sm">
              All stories
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            <div className="md:col-span-2 md:row-span-2">
              <ArticleCard a={lead} large />
            </div>
            {rest.map((a) => (
              <ArticleCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="events">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="events" className="text-[2.2rem] sm:text-[2.8rem]">
              Come and <em>meet us</em>.
            </h2>
            <Link href="/site/events" className="btn btn-sm">
              All events
            </Link>
          </div>
          <ul className="grid gap-5 md:grid-cols-3">
            {upcoming.map((e) => (
              <li key={e.id} className="card-tint">
                <p className="label text-deepred">{eventWhen(e.startsAt)}</p>
                <h3 className="mt-2 font-serif text-2xl font-light text-deepred">
                  <Link href={`/site/events/${e.slug}`} className="text-deepred no-underline hover:underline">
                    {e.title}
                  </Link>
                </h3>
                <p className="mt-2 text-[15px]">{e.summary}</p>
                {e.location && <p className="mt-2 text-sm">{e.location}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="sunday" className="scroll-mt-6 rounded-[32px] bg-shell px-5 py-14 text-center sm:px-10 sm:py-20" aria-labelledby="sunday-title">
        <h2 id="sunday-title" className="text-balance text-[2.6rem] sm:text-[3.6rem]">
          One email a week. <em className="text-hot!">No fluff.</em>
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-pretty text-[16px]">The week&apos;s stories worth your time, the conversations we&apos;re having, and what&apos;s coming up. Unsubscribe whenever you like.</p>
        <div className="mx-auto mt-6 max-w-2xl">
          <SignupForm status={signup} back="/site" source="home" />
        </div>
      </section>
    </div>
  );
}
