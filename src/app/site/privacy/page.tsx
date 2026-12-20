import type { Metadata } from "next";
import Link from "next/link";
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
  const contact = footer.email ? (
    <a href={`mailto:${footer.email}`}>{footer.email}</a>
  ) : (
    <span className="rounded bg-shell px-1.5">[contact email: add it in Settings → Website footer]</span>
  );

  return (
    <article className="mx-auto max-w-3xl pt-4">
      {PRIVACY_DRAFT && (
        <p role="note" className="mb-8 rounded-2xl border border-signal/40 bg-shell px-5 py-4 text-[15px]">
          <strong>Draft.</strong> This policy is waiting for a legal review and may change before Simply Being Female launches.
        </p>
      )}
      <h1>
        Privacy policy. <em>Plainly put.</em>
      </h1>
      <p className="mt-3 text-[15px] text-ink/70">Last updated {PRIVACY_LAST_UPDATED}</p>

      <div className="mt-8 space-y-8 text-[16.5px] leading-relaxed">
        <section>
          <h2 className="text-2xl">Who we are</h2>
          <p className="mt-2">
            Simply Being Female is an Australian community and media platform for women. This policy explains how we handle personal information under the
            Privacy Act 1988 (Cth) and the Australian Privacy Principles, and, for readers elsewhere, under the laws described in{" "}
            <a href="#outside-australia">If you live outside Australia</a>. Simply Being Female is responsible for your information (the &ldquo;data
            controller&rdquo;). Questions or requests go to {contact}.
          </p>
        </section>

        <section>
          <h2 className="text-2xl">What we collect, and why</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong>The Sunday note.</strong> Your email address, and your name if you give it, so we can send the newsletter you asked for. We record when you
              signed up, confirmed and unsubscribed, so we can show you agreed and never email you after you leave.
            </li>
            <li>
              <strong>Events.</strong> Your name and email when you RSVP, so we can hold your place, run the waitlist, and send you the details and any changes.
            </li>
            <li>
              <strong>Social media.</strong> When you comment on or message our social accounts, the platform shares your public profile name and what you wrote
              with us so we can read and reply. We see only what that platform makes available to page owners.
            </li>
            <li>
              <strong>Spam protection.</strong> To stop automated sign-ups, our forms briefly use your IP address to limit repeated attempts. It is kept in memory
              for about ten minutes and is not stored.
            </li>
          </ul>
          <p className="mt-3">We don&apos;t use advertising trackers on this website, and we don&apos;t sell, rent or trade your personal information.</p>
        </section>

        <section>
          <h2 className="text-2xl">Sensitive conversations</h2>
          <p className="mt-2">
            Some people share experiences of abuse, health, or other personal matters with us. We treat these messages with extra care: they are never answered
            automatically, and we never reply about them in public. If you&apos;re in danger, call 000. For support with domestic, family or sexual violence,
            call 1800RESPECT on 1800 737 732.
          </p>
        </section>

        <section>
          <h2 className="text-2xl">Who we share it with</h2>
          <p className="mt-2">We use a small number of service providers to run the platform. They handle information only on our behalf:</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>our website and database host, which stores the information above;</li>
            <li>our email provider, which delivers the Sunday note and event emails;</li>
            <li>an AI service that helps us sort and draft replies to social media messages and comments. A person reviews anything before it is sent.</li>
          </ul>
          <p className="mt-3">
            Some of these providers may store or process information outside Australia. We choose providers that protect it to a standard comparable to the
            Australian Privacy Principles. We will disclose information to authorities only where the law requires it.
          </p>
        </section>

        <section>
          <h2 className="text-2xl">How long we keep it</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>Sunday note details: while you&apos;re subscribed. After you unsubscribe we keep only a record that you did, so we never email you again.</li>
            <li>Event RSVPs: for the event and a reasonable time after it, then removed.</li>
            <li>Social messages and comments: as long as needed to look after our community, and in line with each platform&apos;s rules.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl">Your choices</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>Every Sunday note has a one-click unsubscribe link.</li>
            <li>You can cancel an RSVP from the link in your confirmation email.</li>
            <li>You can ask to see, correct or delete the information we hold about you by emailing {contact}. We&apos;ll respond within 30 days.</li>
          </ul>
        </section>

        <section id="outside-australia">
          <h2 className="text-2xl">If you live outside Australia</h2>
          <p className="mt-2">
            We aim to meet the standard of the EU and UK General Data Protection Regulation (GDPR) for everyone, wherever they live.
          </p>
          <h3 className="mt-4 text-xl">Why we&apos;re allowed to use your information</h3>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>The Sunday note: your consent, which you can withdraw at any time by unsubscribing.</li>
            <li>Event RSVPs: to provide the place you asked for.</li>
            <li>Reading and replying to social messages, and spam protection: our legitimate interest in running a safe community, balanced against your rights.</li>
            <li>Keeping a record that you unsubscribed, and responding to authorities: to meet our legal obligations.</li>
          </ul>
          <h3 className="mt-4 text-xl">Your rights</h3>
          <p className="mt-2">
            You can ask us to give you a copy of your information, correct it, delete it, limit how we use it, or send it to you or another organisation in a
            common format. You can object to any use based on our legitimate interests, and withdraw consent at any time. Email {contact} and we&apos;ll respond
            within 30 days. You can also complain to the data protection authority where you live.
          </p>
          <h3 className="mt-4 text-xl">Sending information overseas</h3>
          <p className="mt-2">
            We&apos;re based in Australia, and our service providers may be in other countries. When information about people in the EU or UK leaves those
            regions, we rely on the safeguards the law recognises, such as the European Commission&apos;s standard contractual clauses and the UK&apos;s
            equivalent.
          </p>
          <h3 className="mt-4 text-xl">California and other US states</h3>
          <p className="mt-2">
            We don&apos;t sell or share personal information for cross-context behavioural advertising, and we don&apos;t use sensitive personal information to
            infer things about you. You have the right to know what we collect, to correct and delete it, and not to be treated differently for using these
            rights.
          </p>
          <h3 className="mt-4 text-xl">Children</h3>
          <p className="mt-2">Our services are for adults. We don&apos;t knowingly collect information from anyone under 16.</p>
        </section>

        <section>
          <h2 className="text-2xl">Keeping it safe</h2>
          <p className="mt-2">
            Information is sent over encrypted connections. Access to the studio needs a login, and account keys are encrypted when stored. If a data breach is
            likely to cause you serious harm, we will tell you and the Office of the Australian Information Commissioner, as the law requires.
          </p>
        </section>

        <section>
          <h2 className="text-2xl">Complaints</h2>
          <p className="mt-2">
            If you&apos;re unhappy with how we&apos;ve handled your information, email {contact} and we&apos;ll respond within 30 days. If you&apos;re still not
            satisfied, you can complain to the Office of the Australian Information Commissioner at{" "}
            <a href="https://www.oaic.gov.au" target="_blank" rel="noopener noreferrer">
              oaic.gov.au
            </a>
            .
          </p>
        </section>

        <p className="text-[15px]">
          <Link href="/site">Back to Simply Being Female</Link>
        </p>
      </div>
    </article>
  );
}
