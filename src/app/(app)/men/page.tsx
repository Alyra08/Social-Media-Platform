import type { Metadata } from "next";
import { PhotoCredits, Portrait } from "@/components/portrait";
import { Chevron } from "@/components/chevron";
import { CopyButton } from "@/components/copy-button";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { getPeople } from "@/lib/concept-store";
import { type Man, MEN, MEN_CHECKED, MEN_FACT, MEN_LINE, MEN_POSTS, SAY_IT } from "@/lib/men";
import { MoreMen } from "./more";

export const metadata: Metadata = { title: "Good men" };
export const dynamic = "force-dynamic";

const TINT = ["bg-shell", "bg-peachcream", "bg-candy", "bg-rosemist", "bg-peach"];

function Profile({ m, tint }: { m: Man; tint: string }) {
  return (
    <li className={`rounded-[22px] p-5 sm:p-6 ${tint}`}>
      <div className="flex items-center gap-4">
        <Portrait id={m.id} name={m.name} tone="bg-white text-deepred" />
        <div>
          <h3 className="text-[1.7rem] font-medium leading-tight text-ink">{m.name}</h3>
          <p className="mt-0.5 text-[13px]">{m.known}</p>
        </div>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed">{m.about}</p>
      <p className="mt-3 text-[14.5px] text-ink">
        <strong>What SBF can learn.</strong> {m.sbf}
      </p>
      <p className="mt-2 text-[14.5px] text-ink">
        <strong>His record.</strong> {m.record}
      </p>
      {m.note && (
        <p className="mt-2 text-[14.5px] text-ink">
          <strong>Before you post.</strong> {m.note}
        </p>
      )}
      <a href={m.source} target="_blank" rel="noreferrer noopener" className="mt-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-ink underline underline-offset-4">
        Read about {m.name} <Chevron newTab />
      </a>
    </li>
  );
}

export default async function MenPage() {
  const user = await requireUser("viewer");
  const mine = await getPeople(await getDb(), "goodMen");
  return (
    <div className="space-y-16">
      <PageHeader eyebrow="Good men" title="Men who get it right" emphasis="get it right" description="Men who treat women well, and men who ask it of each other. When you write about how women are treated, this keeps the good ones in the room." />

      <section aria-label="Where SBF stands" className="feature rounded-[28px] p-7 sm:p-12">
        <p className="max-w-3xl font-serif text-[2rem] font-medium italic leading-[1.15] text-ink sm:text-[2.8rem]">{MEN_LINE}</p>
        <p className="mt-5 max-w-2xl text-[15px]">
          {MEN_FACT.text}{" "}
          <a href={MEN_FACT.href} target="_blank" rel="noreferrer noopener">
            {MEN_FACT.source}
          </a>
        </p>
      </section>

      {(["you", "us"] as const).map((from) => (
        <section key={from} aria-labelledby={`men-${from}`}>
          <h2 id={`men-${from}`} className="text-[2rem] text-ink sm:text-[2.5rem]">
            {from === "you" ? (
              <>
                The men <em>you chose</em>
              </>
            ) : (
              <>
                More to <em>look up to</em>
              </>
            )}
          </h2>
          <p className="mt-2 max-w-2xl text-[15px]">{from === "you" ? "Each profile says what he has done, and is honest about what we couldn't find." : "Suggestions. Each has a public record of standing up for women."}</p>
          <ul className="mt-6 grid items-start gap-4 lg:grid-cols-2">
            {MEN.filter((m) => m.from === from).map((m, i) => (
              <Profile key={m.id} m={m} tint={TINT[i % TINT.length]} />
            ))}
          </ul>
        </section>
      ))}

      <PhotoCredits people={MEN} />

      <MoreMen people={mine} canEdit={user.role !== "viewer"} />

      <section aria-labelledby="say">
        <h2 id="say" className="text-[2rem] text-ink sm:text-[2.5rem]">
          How to <em>say it</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">Name what was done, and who chose it. Never soften harm to be polite, and never blame every man for it. Ava now writes this way too.</p>
        <dl className="mt-5 divide-y divide-[rgb(188_0_7/0.2)] border-y border-[rgb(188_0_7/0.2)]">
          {SAY_IT.map((s) => (
            <div key={s.say} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] sm:gap-8">
              <dt className="text-[14.5px]">
                <span className="font-semibold">Instead of</span> &ldquo;{s.instead}&rdquo;
              </dt>
              <dd className="font-serif text-[1.45rem] font-medium leading-snug text-ink">{s.say}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="men-posts">
        <h2 id="men-posts" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Posts to <em>start with</em>
        </h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MEN_POSTS.map((p, i) => (
            <li key={p} className={`flex flex-col justify-between gap-4 rounded-[22px] p-5 ${TINT[i % TINT.length]}`}>
              <p className="font-serif text-[1.4rem] font-medium leading-snug text-ink">{p}</p>
              <CopyButton text={p} className="btn btn-sm self-start">
                Copy
              </CopyButton>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-3xl text-[14.5px]">
          <strong className="text-ink">When a post touches violence or abuse,</strong> add a content note and 1800RESPECT (1800 737 732). For a man worried about his own behaviour, the Men&apos;s Referral Service is 1300 766 491.
        </p>
        <p className="mt-3 text-[13px]">Profiles checked on the web on {MEN_CHECKED}. News changes, so look a man up again on the day you mention him, link to where he said it, and never write a quote for him.</p>
      </section>
    </div>
  );
}
