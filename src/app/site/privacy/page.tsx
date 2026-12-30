import type { Metadata } from "next";
import Link from "next/link";
import { PrivacyPolicy } from "@/components/privacy-policy";
import { getDb } from "@/db";
import { DEFAULT_SETTINGS, getSetting } from "@/lib/system";
import { PRIVACY_DRAFT, PRIVACY_LAST_UPDATED } from "@/lib/privacy";

/** Privacy policy. A draft until legally reviewed: see src/lib/privacy.ts. */

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Simply Being Female collects, why, how long we keep it, and how to see, correct or delete it.",
  robots: PRIVACY_DRAFT ? { index: false, follow: true } : { index: true, follow: true },
};

export default async function PrivacyPage() {
  const footer = { ...DEFAULT_SETTINGS.siteFooter, ...(await getSetting(await getDb(), "siteFooter")) };

  return (
    <article className="mx-auto max-w-3xl pt-4">
      {PRIVACY_DRAFT && (
        <p role="note" className="mb-8 rounded-2xl border border-signal/40 bg-shell px-5 py-4 text-[15px]">
          <strong>Draft.</strong> This policy is waiting for a legal review and may change before Simply Being Female launches.
        </p>
      )}
      <h1>
        Privacy policy, <em>plainly put</em>
      </h1>
      <p className="mt-3 text-[15px] text-ink/70">In effect from and last updated {PRIVACY_LAST_UPDATED}</p>
      <PrivacyPolicy email={footer.email} />
      <p className="mt-8 text-[15px]">
        <Link href="/site">Back to Simply Being Female</Link>
      </p>
    </article>
  );
}
