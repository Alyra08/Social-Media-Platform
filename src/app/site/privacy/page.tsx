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
    <span className="rounded bg-shell px-1.5">[contact email: add it in Settings › Website footer]</span>
  );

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
      <p className="mt-6 text-[17px] leading-relaxed">
        Trust matters here. You should feel safe being yourself with us, and that includes knowing what happens to anything you share. So here it is, in plain
        words.
      </p>

      <div className="mt-8 space-y-8 text-[16.5px] leading-relaxed">
        <section className="rounded-[22px] bg-shell px-6 py-6">
          <h2 className="text-2xl">The short version</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>We only ask for what we need, and we tell you why.</li>
            <li>We never sell, rent or trade your personal information.</li>
            <li>What you share with us in private is treated with care.</li>
            <li>You can ask to see, correct or delete your information at any time, wherever you live.</li>
            <li>You can leave whenever you like. No hard feelings.</li>
          </ul>
        </section>

        <nav aria-label="On this page">
          <h2 className="text-2xl">Find what you need</h2>
          <div className="mt-3 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            <div>
              <h3 className="label text-deepred">About your information</h3>
              <ul className="mt-2 space-y-1">
                <li>
                  <a href="#who-we-are">Who we are</a>
                </li>
                <li>
                  <a href="#what-we-collect-and-why">What we collect, and why</a>
                </li>
                <li>
                  <a href="#when-you-share-something-personal">When you share something personal</a>
                </li>
                <li>
                  <a href="#cookies-and-advertising">Cookies and advertising</a>
                </li>
                <li>
                  <a href="#how-we-use-ai">How we use AI</a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="label text-deepred">Looking after it</h3>
              <ul className="mt-2 space-y-1">
                <li>
                  <a href="#who-we-share-it-with">Who we share it with</a>
                </li>
                <li>
                  <a href="#sending-information-to-other-countries">Sending information to other countries</a>
                </li>
                <li>
                  <a href="#how-long-we-keep-it">How long we keep it</a>
                </li>
                <li>
                  <a href="#keeping-it-safe">Keeping it safe</a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="label text-deepred">Your choices</h3>
              <ul className="mt-2 space-y-1">
                <li>
                  <a href="#your-rights-wherever-you-live">Your rights, wherever you live</a>
                </li>
                <li>
                  <a href="#delete-my-information">How to delete your information</a>
                </li>
                <li>
                  <a href="#if-youre-unhappy-with-something">If you&apos;re unhappy with something</a>
                </li>
                <li>
                  <a href="#your-country">Your country</a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="label text-deepred">Good to know</h3>
              <ul className="mt-2 space-y-1">
                <li>
                  <a href="#age">Age</a>
                </li>
                <li>
                  <a href="#if-this-policy-changes">If this policy changes</a>
                </li>
              </ul>
            </div>
          </div>
        </nav>

        <section id="who-we-are" className="scroll-mt-6">
          <h2 className="text-2xl">Who we are</h2>
          <p className="mt-2">
            Simply Being Female (SBF) is a community and media platform for women, based in Australia and open to women everywhere. We&apos;re responsible for
            the personal information described here, which some laws call being the &ldquo;data controller&rdquo;. For anything to do with privacy, email{" "}
            {contact}. That inbox is read by the person responsible for privacy at SBF.
          </p>
          <p className="mt-3">
            This policy covers our website, our newsletter, our events and our social media pages. Facebook, Instagram and the other platforms have their own
            privacy policies for what they collect.
          </p>
        </section>

        <section id="what-we-collect-and-why" className="scroll-mt-6">
          <h2 className="text-2xl">What we collect, and why</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong>The Sunday note.</strong> Your email address, and your name if you give it, so we can send the newsletter you asked for. We also record
              when you signed up, confirmed and unsubscribed.
            </li>
            <li>
              <strong>Events.</strong> Your name and email when you RSVP, so we can hold your place, run the waitlist and send you the details.
            </li>
            <li>
              <strong>Comments and messages.</strong> When you comment on, mention or message our social media pages, the platform passes us your public profile
              name and what you wrote, so we can read it and reply.
            </li>
            <li>
              <strong>Page statistics.</strong> Platforms give us totals, such as how many people saw a post. These don&apos;t tell us who you are.
            </li>
            <li>
              <strong>Emails to us.</strong> Your email address and whatever you choose to tell us.
            </li>
            <li>
              <strong>Spam protection.</strong> Our forms briefly use your IP address to limit repeated sign-ups. It&apos;s kept in memory for a short time and
              isn&apos;t saved to our records.
            </li>
          </ul>
          <p className="mt-3">
            You don&apos;t have to give us any of this. Without an email address, though, we can&apos;t send you the Sunday note or save you a place at an
            event.
          </p>
        </section>

        <section id="when-you-share-something-personal" className="scroll-mt-6">
          <h2 className="text-2xl">When you share something personal</h2>
          <p className="mt-2">
            Some women tell us about heartbreak, health, abuse or other private things. You never have to. If you do, we use it only to understand and answer
            you. We won&apos;t reply about it in public, and we won&apos;t share your story in a post, article or podcast unless you&apos;ve clearly said yes.
            You can change your mind, and we&apos;ll take down what we&apos;ve published ourselves.
          </p>
          <p className="mt-3">
            We&apos;re a community, not a crisis or counselling service, and we can&apos;t watch our messages around the clock. If you&apos;re in danger, call
            your local emergency number (000 in Australia, 111 in New Zealand, 999 in the UK, 112 across the EU, 911 in the US and Canada). In Australia,
            1800RESPECT is there day and night on 1800 737 732.
          </p>
        </section>

        <section id="cookies-and-advertising" className="scroll-mt-6">
          <h2 className="text-2xl">Cookies and advertising</h2>
          <p className="mt-2">
            We don&apos;t use advertising or tracking cookies on this website, and we don&apos;t follow you around the internet. If that ever changes,
            we&apos;ll update this page first and ask for your permission where the law requires it. Because we don&apos;t track you across other websites,
            there&apos;s nothing for a &ldquo;Do Not Track&rdquo; browser signal to switch off.
          </p>
          <p className="mt-3">
            We may run adverts on platforms such as Facebook and Instagram. The platform decides who sees them using its own information, and you can change
            that in your settings there. We don&apos;t give platforms our newsletter list to target adverts.
          </p>
          <p className="mt-3">
            Sometimes we may work with a brand. We&apos;ll say so clearly, and we won&apos;t give a brand your personal information unless you&apos;ve agreed.
          </p>
        </section>

        <section id="how-we-use-ai" className="scroll-mt-6">
          <h2 className="text-2xl">How we use AI</h2>
          <p className="mt-2">
            We use an AI service to help sort comments and messages and suggest replies, which means it processes what you wrote. A person reviews replies
            before they&apos;re sent. The one exception is a simple reply to a friendly or everyday comment, which may be sent automatically. Messages we
            recognise as sensitive are always left for a person. We don&apos;t use AI to make decisions that significantly affect you.
          </p>
        </section>

        <section id="who-we-share-it-with" className="scroll-mt-6">
          <h2 className="text-2xl">Who we share it with</h2>
          <p className="mt-2">We share information only with the services that help us run SBF, and only what they need:</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>website hosting and storage;</li>
            <li>email delivery, for the Sunday note and event emails;</li>
            <li>the AI service described above;</li>
            <li>the social media platforms where you talk to us.</li>
          </ul>
          <p className="mt-3">
            We may also disclose information if the law requires it, or if we believe it&apos;s needed to prevent a serious threat to someone&apos;s life or
            safety.
          </p>
        </section>

        <section id="sending-information-to-other-countries" className="scroll-mt-6">
          <h2 className="text-2xl">Sending information to other countries</h2>
          <p className="mt-2">
            We&apos;re based in Australia, and some of our providers store or process information in other countries, including the United States. We take
            reasonable steps to choose providers that protect it properly. Where the law asks for a particular safeguard, such as the European Commission&apos;s
            standard contractual clauses or the UK&apos;s equivalent, that is what we rely on.
          </p>
        </section>

        <section id="how-long-we-keep-it" className="scroll-mt-6">
          <h2 className="text-2xl">How long we keep it</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong>The Sunday note:</strong> while you&apos;re subscribed. If you unsubscribe, we keep your sign-up details and the date you left so we
              don&apos;t email you again. You can ask us to delete those too.
            </li>
            <li>
              <strong>Events:</strong> for as long as we need them to run the event and look after anything that follows from it.
            </li>
            <li>
              <strong>Comments and messages:</strong> for as long as we need them to look after the community, and in line with each platform&apos;s rules.
            </li>
            <li>
              <strong>Backups:</strong> deleted information can stay in our backup copies for a while, until newer copies replace them.
            </li>
          </ul>
        </section>

        <section id="keeping-it-safe" className="scroll-mt-6">
          <h2 className="text-2xl">Keeping it safe</h2>
          <p className="mt-2">
            We limit who can see your information, protect our systems with logins, and encrypt the keys to our connected accounts. No system is perfect. If
            something goes wrong and it&apos;s likely to cause you serious harm, we&apos;ll tell you, and the right authority, as the law requires.
          </p>
        </section>

        <section id="your-rights-wherever-you-live" className="scroll-mt-6">
          <h2 className="text-2xl">Your rights, wherever you live</h2>
          <p className="mt-2">Privacy laws differ from country to country. We think kindness shouldn&apos;t, so we offer these choices to everyone:</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong>See it.</strong> Ask what we hold about you, and for a copy.
            </li>
            <li>
              <strong>Fix it.</strong> Ask us to correct anything that&apos;s wrong.
            </li>
            <li>
              <strong>Delete it.</strong> Ask us to remove it.
            </li>
            <li>
              <strong>Pause it or object.</strong> Ask us to stop or limit how we use it.
            </li>
            <li>
              <strong>Take it with you.</strong> Ask for it in a common format.
            </li>
            <li>
              <strong>Change your mind.</strong> Withdraw your permission at any time.
            </li>
          </ul>
          <p className="mt-3">
            We&apos;ll never treat you differently for asking. Sometimes the law means we have to keep something or can&apos;t share it, and if so we&apos;ll
            explain why.
          </p>
        </section>

        <section id="delete-my-information" className="scroll-mt-6">
          <h2 className="text-2xl">How to delete your information</h2>
          <p className="mt-2">
            Email {contact} with the subject &ldquo;Delete my information&rdquo;. Tell us the email address or social media name you used with us, so we can
            find it. We may ask a simple question to check it&apos;s really you. We&apos;ll delete it and let you know, within 30 days.
          </p>
          <p className="mt-3">
            This includes comments and messages that reached us through Facebook or Instagram. Deleting our copy doesn&apos;t delete the original on the
            platform, so you&apos;ll need to remove that there. You can also unsubscribe from the link in every Sunday note, and cancel an RSVP from the link in
            your confirmation email.
          </p>
        </section>

        <section id="if-youre-unhappy-with-something" className="scroll-mt-6">
          <h2 className="text-2xl">If you&apos;re unhappy with something</h2>
          <p className="mt-2">
            Please tell us first by emailing {contact}. We&apos;ll listen, look into it properly, and reply within 30 days. You can also go straight to the
            privacy authority for your country, listed under <a href="#your-country">Your country</a>.
          </p>
        </section>

        <section id="your-country" className="scroll-mt-6">
          <h2 className="text-2xl">Your country</h2>
          <p className="mt-2">We aim to respect the privacy laws where our community lives. Here&apos;s what may matter to you.</p>
          <h3 className="mt-5 text-xl">Australia</h3>
          <p className="mt-2">
            We follow the Australian Privacy Principles in the Privacy Act 1988. If we can&apos;t sort out a concern with you, you can contact the Office of the
            Australian Information Commissioner at{" "}
            <a href="https://www.oaic.gov.au" target="_blank" rel="noopener noreferrer">
              oaic.gov.au
            </a>
            .
          </p>
          <h3 className="mt-5 text-xl">New Zealand</h3>
          <p className="mt-2">
            You have the right to see and correct your information under the Privacy Act 2020. You can complain to the Privacy Commissioner at{" "}
            <a href="https://www.privacy.org.nz" target="_blank" rel="noopener noreferrer">
              privacy.org.nz
            </a>
            .
          </p>
          <h3 className="mt-5 text-xl">United Kingdom and the European Union</h3>
          <p className="mt-2">Under the UK and EU General Data Protection Regulation (GDPR), we need a lawful reason to use your information. Ours are:</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong>Your consent:</strong> for the Sunday note, and for sharing your story. Where you tell us something sensitive, such as about your health,
              we rely on your explicit consent.
            </li>
            <li>
              <strong>Doing what you asked:</strong> for your place at an event.
            </li>
            <li>
              <strong>Our legitimate interests:</strong> for reading and answering comments and messages, preventing spam, and remembering that you
              unsubscribed. Our interest is running a kind, safe community, balanced against your rights.
            </li>
            <li>
              <strong>The law:</strong> when we&apos;re legally required to keep or share something.
            </li>
          </ul>
          <p className="mt-3">
            You can complain to us directly, and we&apos;ll acknowledge it within 30 days. In the UK you can also go to the Information Commissioner&apos;s
            Office at{" "}
            <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">
              ico.org.uk
            </a>
            . In the EU, you can contact the data protection authority in your country, listed at{" "}
            <a href="https://www.edpb.europa.eu" target="_blank" rel="noopener noreferrer">
              edpb.europa.eu
            </a>
            .
          </p>
          <h3 className="mt-5 text-xl">Canada</h3>
          <p className="mt-2">
            You can ask to see and correct your information, withdraw your consent, and question how we handle it. You can also contact the Office of the
            Privacy Commissioner of Canada at{" "}
            <a href="https://www.priv.gc.ca" target="_blank" rel="noopener noreferrer">
              priv.gc.ca
            </a>
            , or your provincial regulator, including in Quebec.
          </p>
          <h3 className="mt-5 text-xl">United States</h3>
          <p className="mt-2">
            We don&apos;t sell your personal information, or share it for advertising that follows you between websites. If you live in California or another
            state with its own privacy law, you can use the rights above, and someone you&apos;ve authorised can ask for you.
          </p>
          <h3 className="mt-5 text-xl">Everywhere else</h3>
          <p className="mt-2">
            You have the same choices listed above. If your country gives you more rights, tell us and we&apos;ll do our best to respect them.
          </p>
        </section>

        <section id="age" className="scroll-mt-6">
          <h2 className="text-2xl">Age</h2>
          <p className="mt-2">
            SBF is made for women aged 18 and over. We don&apos;t knowingly collect information from anyone under 16. If you think a child has given us theirs,
            please tell us and we&apos;ll delete it.
          </p>
        </section>

        <section id="if-this-policy-changes" className="scroll-mt-6">
          <h2 className="text-2xl">If this policy changes</h2>
          <p className="mt-2">
            We&apos;ll post the new version here and change the date at the top. If it&apos;s a change that really affects you, we&apos;ll make that clear on
            this page, and email you if you&apos;re subscribed.
          </p>
        </section>

        <p className="text-[15px]">
          <Link href="/site">Back to Simply Being Female</Link>
        </p>
      </div>
    </article>
  );
}
