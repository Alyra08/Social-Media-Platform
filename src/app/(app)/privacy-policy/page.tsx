import type { Metadata } from "next";
import { PrivacyPolicy } from "@/components/privacy-policy";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { PRIVACY_DRAFT, PRIVACY_LAST_UPDATED } from "@/lib/privacy";
import { getSetting } from "@/lib/system";
import { savePrivacyEmailAction } from "../actions";

export const metadata: Metadata = { title: "Privacy policy" };
export const dynamic = "force-dynamic";

export default async function PrivacyPolicySection() {
  const user = await requireUser("viewer");
  const email = (await getSetting(await getDb(), "siteFooter"))?.email ?? "";
  const steps: [string, string, boolean][] = [
    ["Written", "In SBF's voice, for women in every country", true],
    ["SBF email added", email || "Never your personal one", Boolean(email)],
    ["Legal check", "Ask someone qualified to read it", !PRIVACY_DRAFT],
    ["Online", "Facebook needs a public link to it", !PRIVACY_DRAFT && Boolean(process.env.SITE_URL)],
  ];
  return (
    <div>
      <PageHeader
        eyebrow="Privacy policy"
        title="Your privacy policy"
        emphasis="privacy policy"
        description="What SBF tells women about their information. This is the same policy your website will show."
      >
        <a href="/site/privacy" target="_blank" rel="noreferrer" className="btn">
          See the public page
        </a>
      </PageHeader>

      <div className="mb-10 grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="ready" className="card">
          <h2 id="ready" className="label text-deepred">
            Before it goes live
          </h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            {steps.map(([name, note, done]) => (
              <li key={name} className="flex items-start gap-3">
                <span aria-hidden className={`mt-[7px] h-2.5 w-2.5 shrink-0 rounded-full ${done ? "bg-signal" : "bg-white ring-1 ring-inset ring-signal"}`} />
                <span className="min-w-0 break-words">
                  <strong className="text-ink">{name}</strong>
                  <span className="sr-only">{done ? " (done)" : " (still to do)"}</span>
                  <br />
                  {note}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="email-title" className="card">
          <h2 id="email-title" className="label text-deepred">
            SBF email
          </h2>
          <p className="mt-4 text-[15px]">Add it once and it fills every gap in the policy. It also shows in your website footer.</p>
          {user.role === "owner" ? (
            <form action={savePrivacyEmailAction} className="mt-4 flex flex-wrap gap-3">
              <input
                name="email"
                type="email"
                defaultValue={email}
                maxLength={120}
                aria-label="SBF email"
                placeholder="Your SBF email"
                className="input min-w-0 flex-1 basis-52"
              />
              <button className="btn btn-primary">Save email</button>
            </form>
          ) : (
            <p className="mt-4 text-[15px]">{email || "Not added yet. Only the owner can add it."}</p>
          )}
        </section>
      </div>

      <article className="card px-6 py-8 sm:px-10">
        <p className="text-[15px]">
          {PRIVACY_DRAFT ? "Draft, last updated " : "Last updated "}
          {PRIVACY_LAST_UPDATED}
        </p>
        <div className="max-w-3xl">
          <PrivacyPolicy email={email} />
        </div>
      </article>
    </div>
  );
}
