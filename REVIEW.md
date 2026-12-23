# First version: items for your review and approval

Built overnight 21–22 November 2026. Nothing has been pushed, published or connected to a real account. Everything below is waiting on you.

## 1. Approvals I need from you

| # | Item | What happens when you approve |
| --- | --- | --- |
| 1 | **Push to GitHub.** The repo is committed locally (5 commits) with `origin` set to `github.com/Alyra08/Social-Media-Platform`. | I run `git push -u origin main`. Secrets (`.env.local`) and local data are git-ignored. |
| 2 | **Anthropic API key.** Add `ANTHROPIC_API_KEY` to `.env.local`. This turns on live research, briefs, captions, design feedback, inbox triage and reports. It costs money per run: the 6 am research sweep with web search is the largest daily cost. | Demo mode switches off and real research starts at 6:00 am Brisbane. |
| 3 | **Hosting choice.** An always-on Node host plus managed Postgres (README → Deployment). Needed for a public HTTPS address, which Instagram, Pinterest and Threads require to fetch images. | I set up deployment config for the host you choose. |
| 4 | **Social developer apps** (only you can create these; each needs your login and some need business verification): Meta (Instagram + Facebook, plus app review for publishing), Threads, LinkedIn (and the SBF company page), X (paid API tier for posting), Pinterest (and which board), TikTok (Content Posting API audit), Google/YouTube. Bluesky only needs an app password. | Paste the IDs and secrets into `.env.local`; each network then shows **Connect** in Integrations. |

## 2. Brand items to confirm

- **Logo file.** Upload the real wordmark in Brand library → type "Logos". Until then, designs use a typographic stand-in.
- **Silk Serif ExtraLight.** It's a licensed font I don't have. Headlines use the brief's fallback, Cormorant Garamond. Drop the licensed font file into `fonts/` and it's used automatically.
- **Where your two documents disagree, I followed the brand brief.** The master spec says "deep cherry red"; the brief says Signal Red #FD0019 and Deep Red #C80014. The spec's pillar is "empowering", but the brief bans "empower" as a verb. Please confirm.
- **The brand checker blocks** exclamation marks, emoji, avoid-list words, war language, vague CTAs, rewritten taglines and any statistic not linked to a verified source. You can override as owner (logged). Tell me if any rule is too strict.
- **Sensitive-comment wording.** On a domestic-violence or harm disclosure, the inbox suggests moving to private messages and sharing 1800RESPECT (1800 737 732) or 000. Please confirm you're happy with that.

## 3. Defaults I chose (all changeable in Settings)

- Research at 6:00 am, plus breaking-news checks at 9 am, 12 pm, 3 pm and 6 pm Brisbane. The breaking checks also watch stories you've already approved for new developments.
- Editorial balance 30 / 20 / 15 / 15 / 10 / 10 (from your spec).
- At most 2 posts per platform per day, and 48 hours between similar topics on the same platform.
- A preference is "learned" after 3 matching signals. One-offs are shown but not applied.
- Auto-replies are **off**. When on, they cover only positive or general comments, never DMs or sensitive topics.
- Retention: denied stories 180 days, read notifications 90 days, routine activity log 365 days, 8 daily database backups kept.
- Every network has a "sandbox" test account option, so you can rehearse publishing safely.

## 4. Try it

```powershell
cd "sbf-platform"; npm run dev
```

Open http://localhost:3000 and sign in with `SBF_OWNER_EMAIL` and `SBF_OWNER_PASSWORD` from `sbf-platform/.env.local`. Change the password in Settings → Team and access.

Suggested walk-through (demo mode):
1. Overview → Run research now
2. Daily news → Approve a story
3. Content approval → edit, then approve
4. Design approval → type "make the headline larger", then Revise with feedback, then Approve
5. Integrations → Add sandbox for Instagram
6. Publishing → Accept recommended time, then Publish now
7. Archive

Sample data from my test run is already in the local database, so you'll see one published sandbox post.

## 5. Verified vs not yet verified

**Verified:**
- 33 automated tests pass: every approval dependency, content-change detection, duplicate-publish prevention, retries and failures, manual-publish confirmation, demo-content blocking, sensitive-reply protection, brand rules, colour rules, design feedback, source verification with a simulated live search, the learning threshold and posting-time rules.
- Type-check, lint and the production build are clean.
- I clicked through the full demo workflow in the browser.
- All 22 screens load.
- No horizontal scrolling at phone width.

**Not yet verified (needs your keys or accounts):**
- Live Claude research and generation: written against the current SDK and type-checked, but never run with a real key.
- Every real social network connection and publish: written to each network's published API, but untested until the developer apps exist.
- Pulling follower counts and audience demographics: the analytics screens are ready, but no adapter fetches them yet.

## 6. Not built yet (next phases)

- Direct video upload to TikTok and YouTube. These currently go through the manual-publish flow with a notification and instructions.
- Canva Connect integration. Canva designs can be uploaded today.
- AI image generation for photos. The designs are typographic and brand-built; the arch shapes take your uploaded photos.
- Phase 5 items: public website, newsletter sending, membership, events.
- A privacy policy and Australian Privacy Act review of the community inbox data. This needs a human or legal review.

## 7. Things I changed on your computer

- Downloaded open-licence Google Fonts (Anton, Cormorant Garamond, Nunito Sans, Mrs Saint Delafield) from Google's official repository into `sbf-platform/fonts/`, and copied your Brolia fonts there.
- The local database, uploads and backups live in `%LOCALAPPDATA%\sbf-platform`, outside OneDrive, because syncing a live database can corrupt it. Consider moving the whole project out of OneDrive too, because `node_modules` is large and syncs slowly.
- `.env.local` holds generated secrets and your owner login. It's git-ignored; keep it private.
- Pinned and renamed this Claude session, and kept the computer awake while I worked.

---

# Second round: public website, Sunday note, events, Canva, keys in Settings

Built 22 November 2026. Nothing was published, emailed or connected to a real account.

## New
- **Keys and connections (Settings).** Paste any API key whenever you're ready: Anthropic, Resend email, Canva, each social network and the public web address. Keys are encrypted, switch on without a restart, show only their last four characters, and every change goes in the audit log.
- **Public website at `/site`.** Includes a home page, a searchable stories and knowledge hub with topics, article pages with SEO and sources, events with RSVPs, and the Sunday note sign-up. It has a sitemap, and search engines are told to index only the public site.
- **Website section in the studio.** Every story you approve gets an article here. You can write it, brand-check it, preview it, then approve and publish. A change after approval takes the article off the site until you approve it again. Articles built on demo research can't be published.
- **Sunday note.** Sign-ups need email confirmation. You approve each issue before it sends. Each subscriber gets an issue at most once, and every email has one-click unsubscribe. Until email is set up, sign-ups are still collected, and you can export the list and download issues as HTML to send from another tool.
- **Events.** You approve each listing before it goes live. Events can have a limit on places and a waitlist that moves people up automatically, and you can export the RSVP list.
- **Canva.** From Design approval you can open a copy of a design in Canva, or start a blank one at the right size. Bring it back and it goes through design approval as normal.

## Needs you
1. **Resend account** (for emails), with your sending domain verified there. Add the key and the "send from" address in Settings.
2. **Canva developer integration** at canva.com/developers. Use the redirect URL `<studio address>/api/oauth/canva/callback`. To test locally, open the studio at http://127.0.0.1:3000, because Canva doesn't accept "localhost".
3. **Privacy policy.** The site now collects names and emails for the Sunday note and events. This needs a privacy policy and an Australian Privacy Act check before launch.
4. **Your own domain** for the website, if you want one. Set `SITE_URL` in the hosting environment.

## Verified
- 49 automated tests pass (16 of them new): keys, approval and reset for articles, issues and events, brand blocks, demo blocking, sending only once, waitlist moving people up, safe article rendering, and the Canva import (against a simulated Canva).
- Type-check, lint and the production build are clean.
- In the browser: every public page loads, a test sign-up works, unknown pages return "not found", studio pages still need a login, and there's no sideways scrolling at phone width.

## Not verified
- The signed-in studio screens (Website, Settings → Keys, the Canva buttons) in the browser. I couldn't sign in because the login is in `.env.local`. The logic behind them is covered by the tests, and the build checks they compile.
- Real email sending through Resend, and the real Canva API. Both are written to the providers' published APIs but need your accounts.

## Not built yet
- Membership and member accounts, private discussion groups, user-submitted stories, paid events and ticketing.

---

# Privacy policy draft (20 December 2026)

- **New page at `/site/privacy`**, linked from the site footer. It's written from what the platform actually collects: Sunday note sign-ups, event RSVPs, social comments and DMs in the inbox, and a short-lived spam check on the forms. It covers the Australian Privacy Act and APPs, plus a GDPR-standard section for readers outside Australia (lawful bases, rights, overseas transfers, California, children).
- **It's a draft.** While `PRIVACY_DRAFT` in `src/lib/privacy.ts` is `true`, the page shows a draft notice, is kept out of search engines and is left out of the sitemap. Set it to `false` after a privacy lawyer has signed it off.
- **Needs you:** add a contact email in Settings → Website footer (the page shows a placeholder until then), and have a lawyer check the text, especially the retention periods and the list of providers once hosting and email are chosen.

---

# Content bank: weeks of posts ahead (20 December 2026)

Built so you can bank about two months of evergreen posts in two weeks, then keep up day to day with news posts on top.

## New: Create → Content bank (`/bank`)
1. **Plan.** Choose the start week, how many weeks (up to 12), ideas a week (up to 14), the sizes for each idea (up to 6) and the look, plus anything to weave in (a launch, the first circle). Ava writes a title and angle for every idea, balanced to your pillar targets and rotating content types. She avoids repeating recent posts. Event invites and community spotlights are left out because they need real details.
2. **Review the ideas.** Edit or skip any idea before it's drafted.
3. **Draft.** Draft a week, two weeks or everything. Each idea becomes a post set (a post and a design for every size). Each set gets provisional times on its planned day, and drafts hold their slots so a batch doesn't pile onto one time.
4. **Approve.** "Send drafted ideas for approval" sends the whole batch to Content approval and Design approval. The usual safeguards apply to every post.
5. **Schedule.** "Schedule approved" (owner) keeps each approved post in its planned slot.

The page shows where every idea is up to, from idea through drafted, awaiting approval, approved and scheduled to live, plus the pillar mix against Ava's targets. Deleting a plan can keep its drafts or remove the unsent ones. Posts already sent for approval are never removed.

## Good to know
- **It needs the Anthropic key to be useful.** In demo mode, ideas are simple starting points built from your pillars, and drafts need their captions written by hand. Demo content can't be posted to real accounts.
- **Each platform's best times and your spacing rules still apply:** at most 2 posts a day per platform, 3 hours apart, and 48 hours between similar topics. LinkedIn and X have fewer good slots, so with many ideas a week some posts roll into the next free slot.
- **Rough AI cost:** one call plans the whole bank, then one call per idea drafts it (for example 40 calls for 8 weeks × 5). Drafting everything at once takes several minutes.

## Verified
- 11 new tests (96 in total), covering pillar shares and spread, weeks starting Monday in Brisbane, drafting in order inside each week without slot collisions, the full approval and scheduling path, edit and skip rules, and deleting with and without drafts. Typecheck, lint and the production build are clean.
- In the browser (demo mode): planned a 1-week test bank, drafted both ideas onto their planned days, then deleted it with its drafts. No sideways scrolling at phone width.

## Not verified
- Ava's real idea and caption writing. It needs the Anthropic key and has only been type-checked.

---

# Trend radar: emerging trends, twice a day (20 December 2026)

- **Ava scans for emerging social trends at 7:15 am and 3:15 pm Brisbane** (`ava:radar`). She looks at TikTok, Reels, Threads, Pinterest, LinkedIn, X and Shorts for new formats, sounds, memes, rising hashtags and the conversations women are starting.
- **Only trends a real search result backs are kept.** Low-fit trends (anything that clashes with the voice, mocks women or depends on a sensitive event) are dropped. Each trend is tracked across scans: first seen, how many scans, and its stage (emerging, rising, peaking, fading). Trends not seen for 10 days drop off.
- **Where you see them:** "Emerging now" on Ava's page (`/ava#radar`), a short "Emerging now" panel on the Overview, and a notification for each new one (it can be turned off in Settings).
- **Acting on one:** "Join this trend" drafts a post set in SBF's voice for your approval. "Not for us" dismisses it for good. Live trends are also added to every draft Ava writes, with a "never force it" instruction and any caution.
- Ava's starting briefing now includes the 2027 social media trends, with the November analysis unchanged.
- **Cost:** each scan is one web-research call (up to 12 searches) plus one short structuring call, twice a day.
- **Verified:** 5 new tests (101 in total) cover source verification, dropping low-fit trends, tracking across scans, dismissals, expiry, feeding into Ava's prompt, and drafting a post set. Typecheck and lint are clean. Not yet seen running live: it needs the Anthropic key.

---

# Local database protection (20 December 2026)

**What happened:** the local database was damaged today and had to be repaired with PostgreSQL's `pg_resetwal`. Nothing was lost. The cause was production builds run while the dev server was open: a build prerenders pages in several worker processes, each opened the same embedded database, and the old start-up code removed Postgres's own lock file, so nothing stopped them.

**Now:**
- **Builds never open the database.** `getDb()` tells Next.js to render studio pages per request during a build. Verified: a full build created no database at all.
- **One process per data folder.** A second process is refused with a clear message instead of damaging the data. Verified with two production servers on one folder: the second was refused.
- **Clean close** on Ctrl+C or a stop signal, and a **checkpoint every 10 minutes**.
- **Backup on every start** (at most every 12 hours), as well as the nightly one, with the newest 10 kept. Backups are written under a temporary name first. Verified: a start-up backup was made.
- **A plain-English message** if the database won't open, pointing to the backups and the new README section "Repairing the local database".
- **Kept from the repair**, in `%LOCALAPPDATA%\sbf-platform`: `pg-damaged-2026-12-20` and `pg-copy-before-unlock-2026-12-20`. Delete them once you're happy.
- 3 new tests (104 in total). Lint and the production build are clean.

---

# Content direction: more feminist, more human (20 December 2026)

- **Ava's pillars** now include "Equal, not extra" (equality and rights), "Safe to be you" (DV, coercive control, consent, online safety), "What is hurting us" (loneliness including the male loneliness epidemic, burnout, cost of living, health gaps, online hate), "Be human", "Look good, feel good" (fashion, style, beauty) and "Wellbeing, out loud". The old pillar keys are kept, so earlier posts stay tagged.
- **Brand brief:** adds "What we talk about" and rules for sensitive topics. Every DV, sexual violence or suicide post ends with 1800RESPECT, Lifeline and 000 (MensLine for men), with no graphic detail and no victim-blaming.
- **Research:** new areas K (men, loneliness and the people around us), L (fashion, beauty and looking good) and M (what is hurting us), and a new category, "Fashion, beauty and looking good". Default balance: social issues 30, relationships 20, motherhood 15, confidence and wellbeing 15, style 10, humour 5, positive 5.
- **Brand Library brief now drives the AI.** Every AI prompt reads the source-of-truth brief from the Brand Library (`brandBrief(db)`), so the owner's edits take effect on the next draft. It falls back to the code's brief if the Library copy is emptied. An unedited Library copy (version 1) syncs to the code's brief on start-up; an edited one is never overwritten.

---

# Code review and fixes (23 December 2026)

Each publishing, approval, figure, logo and email fix below has a regression test in `tests/safeguards.test.ts` that failed before the fix.

**Publishing**
- An error mid-publish (missing artwork, a disconnected account) marks the post as failed with the reason. Before, it stayed "publishing" forever and held up the other posts due.
- A post cut off mid-publish is flagged for you to check after 15 minutes. It's never re-sent automatically.
- Instagram and Threads: if the post goes live but its link can't be fetched, it counts as published. Before, a retry could post it twice.
- Weekly and monthly posts that were overdue repeat once, in the future, not in a burst. Monthly posts on the 31st use the last day of shorter months. Manually published posts now repeat too.
- X and Bluesky drop the hashtags, then the call to action, before touching the caption. A caption that's too long on its own fails with a message and is no longer cut off.
- Dragging a scheduled post to a time that has passed no longer unschedules it.

**Approval and brand safeguards**
- Editing a post waiting for manual publishing resets its approval.
- Approved designs can't be edited, regenerated or denied in place.
- Every figure in the copy must match a sourced figure in full. Before, only the first was checked, and "5%" passed on a source for "45%".

**Other**
- Published images include the uploaded logo (previews showed it, but the published image left it out).
- The Sunday note waits and retries when the email provider is busy, for up to a day. Before, those subscribers were skipped.
- Changing your password signs out your other devices. An unrecognised role gets no access.
- Uploads work up to 24 MB. The page said 200 MB, but anything over 10 MB was cut off.
- A Canva outage no longer disconnects Canva. "This week" on the Overview is right on Monday mornings. Failure notifications link to the activity log, not a missing page.
- Tests reuse one prepared database: about 1 to 2 minutes a run, down from over 5 with time-outs.

**Verified:** 120 tests, type-check, lint and the production build pass. All 30 main pages load, and a 15 MB upload works, on a throwaway database. **Not verified:** anything against real social, Canva or Resend accounts.
