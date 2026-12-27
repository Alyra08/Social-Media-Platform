import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getProfileDone } from "@/lib/profile";
import { PROFILE_CHECKS } from "@/lib/profile-checks";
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
          Twelve things <em>she notices</em>.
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
              <li key={c.id} className="flex items-start gap-2 border-b border-[rgb(188_0_7/0.16)] py-4">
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

      <section aria-labelledby="bio-title">
        <h2 id="bio-title" className="text-[2rem] text-ink sm:text-[2.5rem]">
          Check <em>your bio</em>.
        </h2>
        <p className="mt-2 max-w-2xl text-[15.5px]">Write it to one woman. She should know within a line that it&apos;s for her.</p>
        <BioCheck />
      </section>
    </div>
  );
}
