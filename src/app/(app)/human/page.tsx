import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { HUMAN_FACTS, PICTURES, PROMISES } from "@/lib/human";
import { getSetting } from "@/lib/system";
import { OwnWords, ReadIt } from "./tools";

export const metadata: Metadata = { title: "Human touch" };
export const dynamic = "force-dynamic";

export default async function HumanPage() {
  const user = await requireUser("viewer");
  const words = await getSetting(await getDb(), "ownWords");
  return (
    <div className="space-y-16">
      <PageHeader eyebrow="Human touch" title="Made by a real woman" emphasis="real woman" description="Your words, your hands, your kitchen bench. This is what a computer can't copy, so put more of it in." />
      <OwnWords words={words} canEdit={user.role !== "viewer"} />
      <ReadIt />
      <section aria-labelledby="pictures">
        <h2 id="pictures" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Eight pictures to take <em>this week</em>
        </h2>
        <p className="mt-2 max-w-2xl text-[15px]">On your phone, near a window, no filter. You can use them behind almost any post.</p>
        <ol className="mt-5 grid gap-x-10 border-t border-[rgb(188_0_7/0.2)] md:grid-cols-2">
          {PICTURES.map((p) => (
            <li key={p.shot} className="border-b border-[rgb(188_0_7/0.2)] py-4">
              <p className="font-serif text-[1.4rem] font-medium leading-snug text-ink">{p.shot}</p>
              <p className="mt-0.5 text-[14px]">{p.why}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="promises" className="rounded-[28px] bg-blush p-6 text-ink sm:p-10">
        <h2 id="promises" className="text-[2rem] text-ink sm:text-[2.5rem]">
          What SBF <em>promises</em>
        </h2>
        <ul className="mt-5 grid gap-x-10 gap-y-5 text-[15px] md:grid-cols-2">
          {PROMISES.map(([t, d]) => (
            <li key={t}>
              <strong className="block">{t}</strong>
              {d}
            </li>
          ))}
        </ul>
        <div className="mt-7 space-y-2 border-t border-[rgb(188_0_7/0.2)] pt-5 text-[14px]">
          {HUMAN_FACTS.map((f) => (
            <p key={f.href}>
              {f.text}{" "}
              <a href={f.href} target="_blank" rel="noreferrer noopener" className="text-ink underline underline-offset-4">
                {f.source}
              </a>
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
