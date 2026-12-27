import Link from "next/link";
import { and, desc, eq, gte, inArray, lte, notInArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  accounts,
  activityLog,
  articles,
  assets,
  brandPreferences,
  briefs,
  competitors,
  designs,
  events,
  interactions,
  notifications,
  posts,
  reports,
  researchRuns,
  stories,
  subscribers,
} from "@/db/schema";
import { Pillars } from "@/components/arches";
import { STAGE_NAME, STAGE_TONE } from "@/components/stage-tone";
import { PLATFORM_LABEL } from "@/components/ui";
import { formatBrisbane } from "@/lib/scheduling";
import { weeklyOverview } from "@/lib/analytics";
import { mondayOf } from "@/lib/content-bank";
import { plannerWarnings } from "@/lib/planner";
import { CATEGORY_LABELS } from "@/lib/brand/brief";
import { aiEnabled } from "@/lib/ai/client";
import { requireUser } from "@/lib/auth";
import { emailReady } from "@/lib/email";
import { canvaStatus } from "@/lib/canva";
import { keyStatuses } from "@/lib/keys";
import { JOBS } from "@/lib/jobs";
import { OUTLETS } from "@/lib/outlets";
import { getProfileDone } from "@/lib/profile";
import { PROFILE_CHECKS } from "@/lib/profile-checks";
import { SHAPES } from "@/lib/reels";
import { runResearchNow } from "./actions";
import { OverviewAnalytics } from "./overview-analytics";
import { Icon } from "./overview-ui";
import { HeroSearch } from "./hero-search";
import { liveSignals } from "@/lib/trend-radar";


const STAGE_ICON: Record<string, string> = { "1": "search", "2": "palette", "3": "calendar", "4": "chat", "5": "chart", "6": "sliders" };

/** Who or what a tile is about in bold, with where it came from in a small white tag. */
function TileByline({ main, tag }: { main: string; tag: string }) {
  return (
    <span className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-4">
      <span className="min-w-0 text-[14.5px] font-bold text-ink [overflow-wrap:anywhere]">{main}</span>
      <span className="rounded-[8px] bg-white px-2.5 py-0.5 text-[12.5px] font-bold text-deepred ring-1 ring-inset ring-blush">{tag}</span>
    </span>
  );
}

/** Shortcut tiles rest on three light tints, one of each in every row and column, so no colour clusters. */
const TILE_TINTS = ["bg-shell hover:bg-(--color-shell)", "bg-peachcream hover:bg-(--color-peachcream)", "bg-peach hover:bg-(--color-peach)"];
const tileTint = (i: number) => TILE_TINTS[(i + Math.floor(i / 3)) % 3];

const COUNT_WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six"];

type Tone = "attention" | "ok" | "setup" | "quiet";
type Capability = {
  href: string;
  title: string;
  blurb: string;
  value: number | string;
  unit: string;
  status?: { label: string; tone: Tone };
};


export default async function Overview() {
  const db = await getDb();
  const me = await requireUser("viewer");
  const firstName = (me.name || me.email.split("@")[0]).trim().split(/\s+/)[0] || "there";
  const n = sql<number>`count(*)::int`;
  const c = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const now = new Date();
  const weekStart = mondayOf(now);
  const in7 = new Date(now.getTime() + 7 * 86400_000);

  const [
    pendingStories,
    briefCount,
    articlesReady,
    articlesLive,
    awaitingContent,
    awaitingDesign,
    brandAssets,
    scheduled,
    needsPublishing,
    liveAccounts,
    inboxOpen,
    subscribersConfirmed,
    upcomingEvents,
    publishedPosts,
    learnedPrefs,
    competitorCount,
    reportCount,
    unread,
    lastRun,
    upcoming,
    attention,
    activity,
    week,
    warnings,
    canva,
    keys,
  ] = await Promise.all([
    c(db.select({ n }).from(stories).where(eq(stories.status, "pending"))),
    c(db.select({ n }).from(briefs)),
    c(db.select({ n }).from(articles).where(eq(articles.status, "ready"))),
    c(db.select({ n }).from(articles).where(eq(articles.status, "published"))),
    c(db.select({ n }).from(posts).where(inArray(posts.status, ["awaiting_content", "revision_requested"]))),
    c(db.select({ n }).from(posts).where(eq(posts.status, "awaiting_design"))),
    c(db.select({ n }).from(assets)),
    c(db.select({ n }).from(posts).where(eq(posts.status, "scheduled"))),
    c(db.select({ n }).from(posts).where(inArray(posts.status, ["failed", "manual_required"]))),
    c(db.select({ n }).from(accounts).where(and(eq(accounts.status, "connected"), eq(accounts.mode, "live")))),
    c(db.select({ n }).from(interactions).where(inArray(interactions.status, ["new", "drafted"]))),
    c(db.select({ n }).from(subscribers).where(eq(subscribers.status, "confirmed"))),
    c(db.select({ n }).from(events).where(and(eq(events.status, "published"), gte(events.startsAt, now)))),
    c(db.select({ n }).from(posts).where(eq(posts.status, "published"))),
    c(db.select({ n }).from(brandPreferences).where(inArray(brandPreferences.state, ["learned", "confirmed"]))),
    c(db.select({ n }).from(competitors)),
    c(db.select({ n }).from(reports)),
    c(db.select({ n }).from(notifications).where(eq(notifications.read, false))),
    db.query.researchRuns.findFirst({ orderBy: desc(researchRuns.startedAt) }),
    db.select().from(posts).where(and(eq(posts.status, "scheduled"), gte(posts.scheduledAt, now), lte(posts.scheduledAt, in7))).orderBy(posts.scheduledAt).limit(6),
    db.select().from(notifications).where(and(eq(notifications.requiresAttention, true), eq(notifications.read, false))).orderBy(desc(notifications.createdAt)).limit(5),
    db.select().from(activityLog).orderBy(desc(activityLog.createdAt)).limit(6),
    weeklyOverview(db, weekStart),
    plannerWarnings(db, now, in7),
    canvaStatus(db),
    keyStatuses(db),
  ]);
  const radar = await liveSignals(db, { limit: 3, includeUsed: false });
  const [templates, topStories, toApprove, nextEvents, openComments, studioDrafts, avaDrafted, weekPosts] = await Promise.all([
    c(db.select({ n }).from(designs).where(eq(designs.isTemplate, true))),
    db.select({ id: stories.id, headline: stories.headline, category: stories.category, score: stories.relevanceScore }).from(stories).where(eq(stories.status, "pending")).orderBy(desc(stories.relevanceScore)).limit(3),
    db.select({ id: posts.id, hook: posts.hook, platform: posts.platform }).from(posts).where(inArray(posts.status, ["awaiting_content", "revision_requested", "awaiting_design"])).orderBy(desc(posts.createdAt)).limit(3),
    db.select({ id: events.id, title: events.title, startsAt: events.startsAt }).from(events).where(and(eq(events.status, "published"), gte(events.startsAt, now))).orderBy(events.startsAt).limit(2),
    db.select({ id: interactions.id, author: interactions.author, text: interactions.text, platform: interactions.platform }).from(interactions).where(inArray(interactions.status, ["new", "drafted"])).orderBy(desc(interactions.priority)).limit(2),
    c(db.select({ n }).from(designs).where(and(eq(designs.source, "studio"), eq(designs.status, "draft")))),
    c(db.select({ n }).from(posts).where(eq(posts.author, "ava"))),
    db
      .select({ id: posts.id, hook: posts.hook, platform: posts.platform, status: posts.status, scheduledAt: posts.scheduledAt })
      .from(posts)
      .where(and(gte(posts.scheduledAt, new Date(now.getTime() - 12 * 3600_000)), lte(posts.scheduledAt, in7), notInArray(posts.status, ["denied", "archived", "saved"])))
      .orderBy(posts.scheduledAt)
      .limit(80),
  ]);
  const ai = aiEnabled();
  const email = emailReady();
  const keysAdded = keys.filter((k) => k.source !== "none").length;

  // Today's priorities, most time-sensitive first: failed posts, then people waiting, then approvals, then new stories.
  const todo = [
    { n: needsPublishing, label: needsPublishing === 1 ? "post needs publishing help" : "posts need publishing help", href: "/publishing", icon: "send", area: "Publishing", cta: "Sort it out" },
    { n: inboxOpen, label: inboxOpen === 1 ? "comment to answer" : "comments to answer", href: "/inbox", icon: "chat", area: "Community inbox", cta: "Reply" },
    { n: awaitingContent, label: awaitingContent === 1 ? "post to approve" : "posts to approve", href: "/content", icon: "check", area: "Content approval", cta: "Review copy" },
    { n: awaitingDesign, label: awaitingDesign === 1 ? "design to approve" : "designs to approve", href: "/design", icon: "palette", area: "Design approval", cta: "Review designs" },
    { n: articlesReady, label: articlesReady === 1 ? "article to approve" : "articles to approve", href: "/website?status=ready", icon: "brief", area: "Website", cta: "Read and approve" },
    { n: pendingStories, label: pendingStories === 1 ? "story to review" : "stories to review", href: "/news", icon: "news", area: "Daily news", cta: "Review stories" },
  ].filter((t) => t.n > 0);

  // The next seven days (Brisbane), one column per day, for the week strip.
  const OFFSET = 10 * 3600_000;
  const dayKey = (d: Date) => new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() + i * 86400_000);
    return {
      key: dayKey(d),
      weekday: i === 0 ? "Today" : d.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", weekday: "short" }),
      date: d.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric" }),
      long: d.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", weekday: "long", day: "numeric", month: "long" }),
      dayMonth: d.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short" }),
      today: i === 0,
    };
  });
  const postsByDay = new Map<string, typeof weekPosts>();
  for (const p of weekPosts) if (p.scheduledAt) postsByDay.set(dayKey(p.scheduledAt), [...(postsByDay.get(dayKey(p.scheduledAt)) ?? []), p]);
  // Counts for the week strip, over the same seven days it shows (not the Monday-to-Sunday calendar week).
  const stripPosts = days.flatMap((d) => postsByDay.get(d.key) ?? []);
  const next7 = {
    planned: stripPosts.length,
    scheduled: stripPosts.filter((p) => p.status === "scheduled").length,
    published: stripPosts.filter((p) => p.status === "published").length,
  };
  // "20 – 26 Dec", or "28 Dec – 3 Jan" across a month end.
  const [firstDay, lastDay] = [days[0], days[days.length - 1]];
  const weekRange =
    firstDay.dayMonth.split(" ")[1] === lastDay.dayMonth.split(" ")[1] ? `${firstDay.date} – ${lastDay.dayMonth}` : `${firstDay.dayMonth} – ${lastDay.dayMonth}`;
  // Content gaps show on the week itself, so Alerts carries only the other planner warnings.
  const otherWarnings = warnings.filter((w) => !w.startsWith("Content gap"));
  const alertCount = Math.min(attention.length, 4) + Math.min(otherWarnings.length, 2);
  const dateLabel = now.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", weekday: "long", day: "numeric", month: "long" });
  const queue = [
    ...topStories.map((s) => ({ key: s.id, href: `/news#${s.id}`, kind: "Story", title: s.headline, meta: `${CATEGORY_LABELS[s.category] ?? s.category} · relevance ${s.score}` })),
    ...toApprove.map((p) => ({ key: p.id, href: `/content?post=${p.id}#${p.id}`, kind: "Post", title: p.hook || "Untitled post", meta: PLATFORM_LABEL[p.platform] ?? p.platform })),
    ...openComments.map((i) => ({ key: i.id, href: "/inbox", kind: "Comment", title: i.text.length > 90 ? `${i.text.slice(0, 90)}…` : i.text, meta: `${i.author} · ${PLATFORM_LABEL[i.platform] ?? i.platform}` })),
  ].slice(0, 6);

  const nextUp = [
    ...upcoming.slice(0, 1).map((p) => ({ key: p.id, href: "/planner", kind: "Next post", title: p.hook || "Untitled post", meta: `${PLATFORM_LABEL[p.platform] ?? p.platform} · ${p.scheduledAt ? formatBrisbane(p.scheduledAt) : ""}` })),
    ...nextEvents.slice(0, 1).map((e) => ({ key: e.id, href: `/website/events/${e.id}`, kind: "Event", title: e.title, meta: formatBrisbane(e.startsAt) })),
  ];
  const setupChecklist = [
    { label: "AI research and writing", on: ai, href: "/settings#keys" },
    { label: "Email for the Sunday note", on: email, href: "/settings#keys" },
    { label: "Canva", on: canva.connected, href: "/integrations" },
    { label: "A social account", on: liveAccounts > 0, href: "/integrations" },
  ];

  const profileDone = (await getProfileDone(db)).length;
  const groups: { step: string; title: string; line: string; auto: string; stat: string; tint: string; items: Capability[] }[] = [
    {
      step: "1",
      title: "Find what matters",
      line: "The studio reads the news for you, scores each story for relevance to SBF and turns the ones you approve into briefs.",
      auto: "Research every morning at 6:00 am, competitor check weekly.",
      stat: `${pendingStories} to review`,
      tint: "bg-shell",
      items: [
        {
          href: "/news",
          title: "Daily news",
          blurb: "Research every morning at 6:00 am on what's affecting women. Approve, deny or save each story.",
          value: pendingStories,
          unit: "waiting for you",
          status: pendingStories ? { label: "Needs you", tone: "attention" } : ai ? { label: "Live research", tone: "ok" } : { label: "Demo mode", tone: "setup" },
        },
        {
          href: "/editorial",
          title: "Editorial briefs",
          blurb: "Every approved story becomes a full brief: angle, outline, sources, SEO and headlines.",
          value: briefCount,
          unit: briefCount === 1 ? "brief" : "briefs",
        },
        {
          href: "/competitors",
          title: "Competitors",
          blurb: "Weekly look at what similar brands are posting and where the gaps are.",
          value: competitorCount,
          unit: "being watched",
        },
      ],
    },
    {
      step: "2",
      title: "Create and approve",
      line: "Captions, designs and full articles, drafted in your voice and checked against the brand brief. Nothing goes anywhere until you approve it.",
      auto: "Brand check on every draft; approval resets if anything changes.",
      stat: `${awaitingContent + awaitingDesign + articlesReady} to approve`,
      tint: "bg-peach",
      items: [
        {
          href: "/create",
          title: "Design studio",
          blurb: "Describe a post and the studio drafts the copy and design, then edit everything in the visual editor.",
          value: studioDrafts,
          unit: studioDrafts === 1 ? "draft in progress" : "drafts in progress",
          status: { label: "New", tone: "ok" },
        },
        {
          href: "/reels",
          title: "Reels and Stories",
          blurb: "Your next seven days, first lines that sound like you, and a check for scripts and captions.",
          value: SHAPES.length,
          unit: "ways to start",
          status: { label: "New", tone: "ok" },
        },
        {
          href: "/ava",
          title: "Ava, captions",
          blurb: "Your caption specialist: SEO-aware, algorithm-savvy, rotates pillars and formats, researches trends weekly.",
          value: avaDrafted,
          unit: "captions drafted",
          status: ai ? { label: "Writing live", tone: "ok" } : { label: "Add AI key", tone: "setup" },
        },
        {
          href: "/content",
          title: "Content approval",
          blurb: "Captions and copy for every platform, brand-checked before you see them. Edit, approve or ask for changes.",
          value: awaitingContent,
          unit: "to approve",
          status: awaitingContent ? { label: "Needs you", tone: "attention" } : undefined,
        },
        {
          href: "/design",
          title: "Design approval",
          blurb: "On-brand designs for each post. Give feedback in plain words, upload your own, or edit in Canva.",
          value: awaitingDesign,
          unit: "to approve",
          status: awaitingDesign ? { label: "Needs you", tone: "attention" } : canva.connected ? { label: "Canva on", tone: "ok" } : undefined,
        },
        {
          href: "/website",
          title: "Website articles",
          blurb: "Write, brand-check, preview and publish full articles to the public website.",
          value: articlesLive,
          unit: `live${articlesReady ? ` · ${articlesReady} to approve` : ""}`,
          status: articlesReady ? { label: "Needs you", tone: "attention" } : undefined,
        },
        {
          href: "/brand",
          title: "Brand library",
          blurb: "Your brand brief, logos, fonts, photos and templates. Everything the studio creates follows it.",
          value: brandAssets + templates,
          unit: "files and templates",
        },
      ],
    },
    {
      step: "3",
      title: "Schedule and publish",
      line: "Approved posts land on the calendar at the best time for each platform, then go out on their own. If anything fails, you hear about it.",
      auto: "Publishing checks every few minutes, with retries.",
      stat: `${scheduled} scheduled`,
      tint: "bg-shell",
      items: [
        {
          href: "/planner",
          title: "Planner",
          blurb: "Calendar of everything planned, with recommended posting times and spacing warnings.",
          value: scheduled,
          unit: "scheduled",
          status: warnings.length ? { label: `${warnings.length} ${warnings.length === 1 ? "warning" : "warnings"}`, tone: "quiet" } : undefined,
        },
        {
          href: "/publishing",
          title: "Publishing",
          blurb: "Posts go out on time through each network. Anything that fails or needs a manual post shows here.",
          value: needsPublishing,
          unit: "need attention",
          status: needsPublishing ? { label: "Needs you", tone: "attention" } : undefined,
        },
        {
          href: "/profile",
          title: "Your profile",
          blurb: "What a woman sees in her first ten seconds on your Instagram, in the order worth fixing.",
          value: profileDone,
          unit: `of ${PROFILE_CHECKS.length} checks done`,
        },
        {
          href: "/get-published",
          title: "Get published",
          blurb: "Magazines, websites and communities around the world that publish women's own stories, with how to send yours.",
          value: OUTLETS.length,
          unit: "places to send your story",
        },
        {
          href: "/integrations",
          title: "Integrations",
          blurb: "Connect Instagram, Facebook, TikTok, LinkedIn, Pinterest, Threads, X, Bluesky, YouTube and Canva.",
          value: liveAccounts,
          unit: liveAccounts === 1 ? "account connected" : "accounts connected",
          status: liveAccounts ? { label: "Connected", tone: "ok" } : { label: "Not connected", tone: "setup" },
        },
      ],
    },
    {
      step: "4",
      title: "Your community",
      line: "Comments and messages in one inbox, the Sunday note, events with RSVPs and the public website where it all lives.",
      auto: "Comments sorted by priority; sensitive ones always come to you.",
      stat: `${subscribersConfirmed} ${subscribersConfirmed === 1 ? "subscriber" : "subscribers"}`,
      tint: "bg-peach",
      items: [
        {
          href: "/inbox",
          title: "Community inbox",
          blurb: "Comments and messages sorted by priority, with suggested replies. Sensitive ones always come to you.",
          value: inboxOpen,
          unit: "to answer",
          status: inboxOpen ? { label: "Needs you", tone: "attention" } : undefined,
        },
        {
          href: "/website/newsletter",
          title: "Sunday note",
          blurb: "Newsletter sign-ups from the website, and a weekly email you approve before it sends.",
          value: subscribersConfirmed,
          unit: subscribersConfirmed === 1 ? "subscriber" : "subscribers",
          status: email ? { label: "Email on", tone: "ok" } : { label: "Email not set up", tone: "setup" },
        },
        {
          href: "/website/events",
          title: "Events",
          blurb: "Circles, workshops and meetups with RSVPs, places and a waitlist.",
          value: upcomingEvents,
          unit: "coming up",
        },
        {
          href: "/site",
          title: "Public website",
          blurb: "What the public sees: your stories, a searchable hub, events and the Sunday note sign-up.",
          value: articlesLive,
          unit: articlesLive === 1 ? "story online" : "stories online",
          status: { label: "Public", tone: "quiet" },
        },
      ],
    },
    {
      step: "5",
      title: "Learn and improve",
      line: "Real results from every platform, the signals the algorithms reward, and what the studio has learned from your approvals.",
      auto: "Results collected daily; reports weekly, monthly and quarterly.",
      stat: `${learnedPrefs} learned`,
      tint: "bg-shell",
      items: [
        {
          href: "/analytics",
          title: "Analytics",
          blurb: "Reach, engagement and what's working, with weekly, monthly and quarterly reports.",
          value: reportCount,
          unit: reportCount === 1 ? "report" : "reports",
        },
        {
          href: "/intelligence",
          title: "Brand intelligence",
          blurb: "What the studio has learned from your approvals and edits. Confirm, rewrite or dismiss each one.",
          value: learnedPrefs,
          unit: "preferences learned",
        },
        {
          href: "/archive",
          title: "Archive",
          blurb: "Every published post with its research, approvals, designs and results.",
          value: publishedPosts,
          unit: "published",
        },
      ],
    },
    {
      step: "6",
      title: "Set up and settings",
      line: "Add keys and accounts whenever you're ready. Each one switches its part of the studio on straight away.",
      auto: `${Object.keys(JOBS).length} jobs run on their own once set up.`,
      stat: `${setupChecklist.filter((s) => s.on).length} of ${setupChecklist.length} on`,
      tint: "bg-peach",
      items: [
        {
          href: "/settings#keys",
          title: "Keys and connections",
          blurb: "Add API keys whenever you're ready: Anthropic, email, Canva and each social network.",
          value: `${keysAdded}/${keys.length}`,
          unit: "added",
          status: ai ? { label: "AI on", tone: "ok" } : { label: "Add AI key", tone: "setup" },
        },
        {
          href: "/settings",
          title: "Settings and automation",
          blurb: "Schedules, posting limits, editorial balance, auto-replies, your team and the audit log.",
          value: Object.keys(JOBS).length,
          unit: "automated jobs",
        },
        {
          href: "/notifications",
          title: "Notifications",
          blurb: "Everything the studio has told you, in one place.",
          value: unread,
          unit: "unread",
        },
      ],
    },
  ];

  const ICON: Record<string, string> = {
    "/news": "news", "/editorial": "brief", "/competitors": "eye", "/content": "check", "/design": "palette", "/website": "globe", "/brand": "book",
    "/planner": "calendar", "/publishing": "send", "/get-published": "book", "/reels": "video", "/profile": "person", "/integrations": "plug", "/inbox": "chat", "/website/newsletter": "mail", "/website/events": "event", "/site": "globe",
    "/analytics": "chart", "/intelligence": "spark", "/archive": "archive", "/settings#keys": "key", "/settings": "sliders", "/notifications": "bell", "/create": "plus", "/ava": "spark",
  };
  // Welcome tiles: light pink cards (Fierce Pink at 2%), red line icon, bold name, one live line. Icon beside text on phones, above it from tablet up.
  const welcomeTileCls =
    "group flex h-full items-start gap-3.5 rounded-[22px] p-4 text-left no-underline transition-all duration-200 hover:-translate-y-1 sm:flex-col sm:gap-4 sm:p-5";
  const welcomeIconCls = "h-7 w-7 shrink-0 text-signal transition-transform group-hover:scale-110 sm:h-8 sm:w-8";
  // One quiet surface for every working panel on this page: white, hairline edge, generous radius. No shadows (brand rule).
  const panel = "rounded-[24px] bg-white shadow-card ring-1 ring-inset ring-[rgb(188_0_7/0.24)]";
  const todoTotal = todo.reduce((sum, t) => sum + t.n, 0);
  const setupOn = setupChecklist.filter((s) => s.on).length;

  return (
    <div className="space-y-20">
      <div>
        {/*
          Banner: the owner's confetti photograph (recoloured to the brand palette, on white) and the greeting.
          Today's priorities overlap its faded bottom edge, so the first thing below the welcome is what needs doing.
        */}
        <section aria-labelledby="hero" className="relative isolate min-h-[560px] overflow-hidden rounded-t-[32px] sm:min-h-[640px] xl:min-h-[700px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-lipstick-2400.jpg"
            srcSet="/images/hero-lipstick-1200.webp 1200w, /images/hero-lipstick-2400.webp 2400w"
            sizes="(max-width: 1024px) 100vw, 1200px"
            alt=""
            aria-hidden
            className="absolute inset-0 -z-10 h-full w-full object-cover object-top [mask-image:linear-gradient(to_bottom,#000_58%,transparent_100%)]"
            fetchPriority="high"
          />
          <div className="flex min-h-[560px] flex-col items-center justify-end px-6 pb-32 pt-56 text-center sm:min-h-[640px] sm:px-10 sm:pb-36 xl:min-h-[700px]">
            <h1 id="hero" className="text-[2.6rem] font-medium leading-[1.02] text-ink sm:text-6xl xl:text-[4.4rem]">
              Welcome back, <em className="text-deepred">{firstName}</em>.
            </h1>
            <p className="mt-3 text-[17px] sm:text-[19px]">
              What are we making{" "}
              <span className="script inline-block text-[1.7em] leading-none text-deepred" style={{ transform: "translateY(0.12em)" }}>
                today?
              </span>
            </p>
            <HeroSearch />
          </div>
        </section>

        {/* Today at a glance, as a bento grid. "Red leads" (owner choice, 27 Dec 2026): Lipstick Red for what needs doing,
            Poster Pink beside it in a checkerboard, two light tints for the quieter tiles, and one Sunshine Light button with Fierce Pink writing. */}
        <section aria-labelledby="priorities" className="relative z-10 -mt-20 px-3 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 id="priorities" className="sr-only">
              Today at a glance
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              {/* Waiting on you */}
              <div className="relative flex flex-col overflow-hidden rounded-[28px] bg-[#BC0007] p-6 text-white sm:col-span-2 sm:p-7 lg:col-span-3">
                <span aria-hidden className="pointer-events-none absolute -bottom-10 -right-4 font-poster text-[13rem] leading-none opacity-[0.1] lining-nums">{todoTotal}</span>
                <p className="label relative text-white">Waiting on you</p>
                {todo.length > 0 ? (
                  <>
                    <p className="relative mt-3 font-poster text-[5.5rem] leading-[0.85] lining-nums tabular-nums">{todoTotal}</p>
                    <ul className="relative mt-5 divide-y divide-white/20 border-y border-white/20">
                      {todo.map((t) => (
                        <li key={t.href}>
                          <Link href={t.href} className="group flex items-center gap-2 py-2.5 text-white no-underline sm:gap-3">
                            <span className="w-8 font-poster text-[1.6rem] leading-none lining-nums tabular-nums sm:w-10">{t.n}</span>
                            <span className="min-w-0 flex-1 text-[15.5px] font-normal sm:text-[16px]">{t.label}</span>
                            <span className="shrink-0 text-[13px] font-bold opacity-90">
                              <span className="hidden sm:inline">{t.cta} </span><span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">→</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <p className="relative mt-3 font-serif text-[2.6rem] font-medium leading-tight">
                      All <em className="text-gold">caught up</em>.
                    </p>
                    <p className="relative mt-2 text-[15px] text-white/90">
                      Nothing needs you right now. {next7.planned} {next7.planned === 1 ? "post is" : "posts are"} planned this week, and new stories arrive at 6:00 am.
                    </p>
                  </>
                )}
              </div>

              {/* This week */}
              <Link href="/planner" className="group flex flex-col rounded-[24px] bg-[#FAC6D4] p-6 no-underline sm:col-span-2 lg:col-span-3">
                <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <span className="label whitespace-nowrap text-deepred">This week</span>
                  <span className="text-[12.5px] text-ink lining-nums">
                    {next7.planned} planned · {weekRange}
                  </span>
                </span>
                <span className="mt-4 grid flex-1 grid-cols-7 gap-1 sm:gap-1.5">
                  {days.map((d) => {
                    const list = postsByDay.get(d.key) ?? [];
                    return (
                      <span key={d.key} title={`${d.long}: ${list.length} ${list.length === 1 ? "post" : "posts"}`} className={`flex min-h-[76px] min-w-0 flex-col gap-1 rounded-[10px] px-0.5 py-1.5 text-center sm:min-h-[84px] sm:rounded-[12px] sm:p-1.5 ${list.length ? "bg-white" : "border border-dashed border-[#BC0007]/60 bg-white"}`}>
                        <span className={`text-[11px] font-bold ${d.today ? "text-[#BC0007]" : "text-charcoal"}`}>
                          {d.today ? (<><span className="sm:hidden">{d.long.slice(0, 3)}</span><span className="hidden sm:inline">{d.weekday}</span></>) : d.weekday}
                        </span>
                        <span className="text-[13px] font-bold text-ink lining-nums">{d.date}</span>
                        {list.length ? (
                          list.slice(0, 3).map((p) => <span key={p.id} aria-hidden className={`h-1.5 rounded-full ${p.status === "published" ? "bg-[#FC9389]" : "bg-[#EB417B]"}`} />)
                        ) : (
                          <span className="mt-auto text-[10.5px] font-bold text-[#BC0007]">Gap</span>
                        )}
                      </span>
                    );
                  })}
                </span>
              </Link>

              {/* Next post: the second red tile, and the one Sunshine Light button */}
              <div className="flex min-h-[15rem] flex-col items-start rounded-[28px] bg-[#BC0007] p-6 text-white sm:col-span-2 sm:p-7 lg:order-2 lg:col-span-4">
                <p className="label text-white">{nextUp[0]?.kind ?? "Next post"}</p>
                {nextUp[0] ? (
                  <Link href={nextUp[0].href} className="mt-2 block max-w-xl text-white no-underline">
                    <span className="line-clamp-3 font-serif text-[2rem] font-medium leading-[1.1] sm:text-[2.5rem]">{nextUp[0].title}</span>
                    <span className="mt-2 block text-[14px]">{nextUp[0].meta}</span>
                  </Link>
                ) : (
                  <p className="mt-2 font-serif text-[2.2rem] font-medium leading-[1.1] text-white sm:text-[2.9rem]">
                    Nothing scheduled <em>yet</em>.
                  </p>
                )}
                <span className="mt-auto pt-6">
                  <Link href="/create" className="inline-flex min-h-13 items-center gap-2 rounded-[14px] bg-peachcream px-6 font-poster text-[1.45rem] uppercase leading-none text-hot no-underline transition-colors hover:bg-white hover:text-hot focus-visible:outline-white">
                    <Icon name="plus" className="h-6 w-6 [stroke-width:3.5]" />
                    Create a post
                  </Link>
                </span>
              </div>

              {/* Latest comment, Top story and Ava's radar are one family: same tint, title and small print (owner request, 28 Dec 2026). */}
              <Link href="/inbox" className="group flex flex-col rounded-[28px] bg-shell p-6 no-underline transition-colors hover:bg-blush/50 sm:col-span-2 lg:order-1 lg:col-span-2">
                <span className="label text-deepred">Latest comment</span>
                {openComments[0] ? (
                  <>
                    <span className="mt-2 line-clamp-4 font-serif text-[1.35rem] font-medium leading-[1.15] text-ink">&ldquo;{openComments[0].text}&rdquo;</span>
                    <TileByline main={openComments[0].author} tag={PLATFORM_LABEL[openComments[0].platform] ?? openComments[0].platform} />
                  </>
                ) : (
                  <span className="mt-2 font-serif text-[1.35rem] font-medium leading-[1.15] text-ink">No comments waiting.</span>
                )}
              </Link>

              {/* Top story */}
              <Link href={topStories[0] ? `/news#${topStories[0].id}` : "/news"} className="group flex flex-col rounded-[28px] bg-shell p-6 no-underline transition-colors hover:bg-blush/50 lg:order-3 lg:col-span-3">
                <span className="label text-deepred">Top story</span>
                {topStories[0] ? (
                  <>
                    <span className="mt-2 line-clamp-4 font-serif text-[1.35rem] font-medium leading-[1.15] text-ink">{topStories[0].headline}</span>
                    <TileByline main={CATEGORY_LABELS[topStories[0].category] ?? topStories[0].category} tag={`Relevance ${topStories[0].score}`} />
                  </>
                ) : (
                  <span className="mt-2 line-clamp-4 font-serif text-[1.35rem] font-medium leading-[1.15] text-ink">No new stories until 6:00 am.</span>
                )}
              </Link>

              {/* Ava's radar, with the way to run research */}
              <div className="flex flex-col rounded-[28px] bg-shell p-6 lg:order-4 lg:col-span-3">
                <p className="label text-deepred">Ava&apos;s radar</p>
                {radar[0] ? (
                  <Link href="/ava#radar" className="block text-ink no-underline">
                    <span className="mt-2 line-clamp-3 font-serif text-[1.35rem] font-medium leading-[1.15] text-ink">{radar[0].name}</span>
                    <span className="mt-2 line-clamp-2 text-[13.5px]">{radar[0].angle}</span>
                  </Link>
                ) : (
                  <p className="mt-2 line-clamp-4 font-serif text-[1.35rem] font-medium leading-[1.15] text-ink">{ai ? "Nothing new. Ava scans twice a day." : "Ava's radar starts when the Anthropic key is added."}</p>
                )}
                <span className="mt-auto flex flex-wrap gap-x-5 pt-2">
                  {radar.length > 1 && (
                    <Link href="/ava#radar" className="inline-flex min-h-11 items-center text-[14px] font-bold no-underline hover:underline">
                      {radar.length - 1} more rising →
                    </Link>
                  )}
                  <Link href="/news" className="inline-flex min-h-11 items-center text-[14px] font-bold no-underline hover:underline">
                    Run research →
                  </Link>
                </span>
              </div>
            </div>
            <p className="mt-4 text-center text-[13px] text-charcoal">
              {dateLabel} · {lastRun ? `Last research ${formatBrisbane(lastRun.startedAt)}` : "No research yet"} · Next run 6:00 am ·{" "}
              <Link href="/ava" className="font-bold">
                Ava&apos;s weekly trends
              </Link>
            </p>
          </div>
        </section>
      </div>

      {/* Start something: the owner's nine shortcut tiles. */}
      <section aria-labelledby="start" className="mx-auto max-w-5xl px-3 sm:px-6">
        <div className="mb-6 text-center">
          <p className="label text-deepred">Shortcuts</p>
          <h2 id="start" className="mt-2 text-[2rem] font-medium text-ink sm:text-[2.4rem]">
            Start <em className="text-deepred">something</em>.
          </h2>
        </div>
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
          <li>
            <form action={runResearchNow.bind(null, "daily")} className="h-full">
              <button className={`${welcomeTileCls} ${tileTint(0)} w-full cursor-pointer`}>
                <Icon name="search" className={welcomeIconCls} />
                <span className="min-w-0">
                  <span className="block text-[16px] font-bold leading-tight text-ink">Run research</span>
                  <span className="mt-1 block text-[13.5px] leading-snug text-charcoal">
                    Find fresh stories now. {pendingStories ? `${pendingStories} waiting to review.` : "Nothing waiting to review."}
                  </span>
                </span>
              </button>
            </form>
          </li>
          {[
            { href: "/create", icon: "plus", title: "Create a post", body: "Describe it in your words. The studio drafts the copy and design." },
            { href: "/design", icon: "palette", title: "Designs", body: awaitingDesign ? `${awaitingDesign} to approve. Edit in the studio or Canva.` : "Approve and edit designs, in the studio or Canva." },
            { href: "/website", icon: "brief", title: "New article", body: "Write, brand-check and publish to your website." },
            { href: "/planner", icon: "calendar", title: "Planner", body: `${week.scheduled} scheduled this week. Calendar and Instagram grid.` },
            { href: "/website/events", icon: "event", title: "Events", body: upcomingEvents ? `${upcomingEvents} coming up. Circles, RSVPs and waitlists.` : "Circles, workshops, RSVPs and waitlists." },
            { href: "/inbox", icon: "chat", title: "Inbox", body: inboxOpen ? `${inboxOpen} to answer, sorted by priority.` : "Comments and messages, sorted by priority." },
            { href: "/website/newsletter", icon: "mail", title: "Newsletter", body: `${subscribersConfirmed} ${subscribersConfirmed === 1 ? "subscriber" : "subscribers"}. Draft and send the Sunday note.` },
            { href: "/analytics", icon: "chart", title: "Analytics", body: "Reach, saves and what to post next." },
          ].map((t, i) => (
            <li key={t.href}>
              <Link href={t.href} className={`${welcomeTileCls} ${tileTint(i + 1)}`}>
                <Icon name={t.icon} className={welcomeIconCls} />
                <span className="min-w-0">
                  <span className="block text-[16px] font-bold leading-tight text-ink">{t.title}</span>
                  <span className="mt-1 block text-[13.5px] leading-snug text-charcoal">{t.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Workspace: the week and the queue on the left; alerts, set-up and automation on the right. */}
      <section aria-label="Your week and what's waiting" className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          {/* The week as a split poster: big "This week" on red, the seven days as a list on pink. */}
          <div className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[28px] md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
            <div className="@container flex flex-col justify-between gap-6 bg-signal p-6 text-white sm:p-8">
              <p className="label text-white">{weekRange}</p>
              <h2 className="font-poster text-[clamp(4rem,36cqi,9rem)] font-normal uppercase leading-[0.84] tracking-normal text-white">
                This
                <br />
                week
              </h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                {[
                  ["Planned", next7.planned],
                  ["Awaiting approval", week.awaitingApproval],
                  ["Scheduled", next7.scheduled],
                  ["Published", next7.published],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col">
                    <dt className="mt-1 text-[13px] font-bold leading-snug">{k}</dt>
                    <dd className="order-first font-poster text-[1.9rem] leading-none lining-nums tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex flex-col gap-2 bg-white p-5 sm:p-7">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="label whitespace-nowrap text-deepred">{stripPosts.length ? "Taking shape" : "Wide open"}</span>
                <Link href="/planner" className="whitespace-nowrap text-[14px] font-bold">
                  Open the planner
                </Link>
              </div>
              <ol className="flex flex-col gap-1.5">
                {days.map((d) => {
                  const list = postsByDay.get(d.key) ?? [];
                  const toApprove = list.filter((p) => p.status !== "scheduled" && p.status !== "published").length;
                  const gap = !d.today && list.length === 0;
                  const summary = list.length
                    ? `${list.length} ${list.length === 1 ? "post" : "posts"}${toApprove ? ` · ${toApprove} to approve` : ""}`
                    : gap
                      ? "Content gap. Create a post"
                      : "Nothing planned. Create a post";
                  return (
                    <li key={d.key}>
                      <Link
                        href={list.length ? "/planner" : "/create"}
                        aria-label={`${d.today ? "Today" : d.long}: ${summary}`}
                        className={`flex min-h-11 items-center gap-3.5 rounded-[14px] px-4 no-underline transition-colors ${
                          d.today ? "bg-signal text-white hover:bg-ink" : "bg-white text-ink ring-inset hover:ring-1 hover:ring-deepred"
                        }`}
                      >
                        <span className="w-8 font-poster text-[1.35rem] leading-none lining-nums">{d.date}</span>
                        <span className="w-16 text-[12.5px] font-extrabold uppercase tracking-[0.1em]">{d.weekday}</span>
                        <span className="ml-auto text-[12.5px] font-extrabold">
                          {list.length ? (
                            summary
                          ) : gap ? (
                            <span className="rounded-[8px] bg-gold px-2.5 py-0.5 text-ink">Gap</span>
                          ) : (
                            "Open +"
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <div className={`${panel} p-5 sm:p-7`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label text-deepred">Your queue</p>
                <h2 className="mt-2 text-[1.9rem] font-medium text-ink">
                  Waiting for <em className="text-deepred">you</em>.
                </h2>
              </div>
            </div>
            {queue.length === 0 && nextUp.length === 0 ? (
              <p className="mt-4 text-[15px]">Nothing waiting. New stories, drafts and comments appear here as they arrive.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[rgb(188_0_7/0.24)]">
                {[...queue, ...nextUp].map((q) => (
                  <li key={q.key}>
                    <Link href={q.href} className="group flex items-center gap-4 py-3.5 no-underline">
                      <span className="w-20 shrink-0">
                        <span className="pill">{q.kind}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold text-ink group-hover:text-deepred">{q.title}</span>
                        <span className="block truncate text-[12.5px] text-charcoal">{q.meta}</span>
                      </span>
                      <span aria-hidden className="shrink-0 text-deepred transition-transform group-hover:translate-x-1">
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="min-w-0 space-y-6" aria-label="Studio status">
          <div className="rounded-[24px] bg-white p-5 ring-2 ring-inset ring-signal sm:p-6">
            <p className="label text-deepred">Alerts</p>
            <h2 className="mt-2 text-[2.2rem] font-light leading-none text-signal">
              {alertCount ? (
                <>
                  {COUNT_WORDS[alertCount] ?? alertCount} <em>for you</em>.
                </>
              ) : (
                <>
                  All <em>clear</em>.
                </>
              )}
            </h2>
            {alertCount === 0 ? (
              <p className="mt-3 text-[14.5px]">Nothing needs your attention.</p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {attention.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <Link href={a.link ?? "/notifications"} className="block rounded-[18px] bg-shell px-4 py-3 no-underline transition-colors hover:bg-blush/50">
                      <span className="block text-[14px] font-bold leading-snug text-ink">{a.title}</span>
                      {a.body && <span className="block truncate text-[13px] text-charcoal">{a.body}</span>}
                    </Link>
                  </li>
                ))}
                {otherWarnings.slice(0, 2).map((w) => (
                  <li key={w} className="rounded-[18px] bg-peachcream px-4 py-3 text-[13px] text-ink">
                    {w}
                  </li>
                ))}
              </ul>
            )}
            <Link href="/notifications" className="mt-4 inline-block text-[13px] font-bold">
              All notifications{unread ? ` (${unread} unread)` : ""}
            </Link>
          </div>

          <div className="rounded-[24px] bg-rosemist p-5 sm:p-6">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <p className="label text-deepred">Emerging now</p>
              <Link href="/ava#radar" className="text-[12.5px] font-bold">
                Trend radar
              </Link>
            </div>
            {radar.length === 0 ? (
              <p className="text-[14px]">{ai ? "Nothing new on the radar. Ava scans twice a day." : "Ava's trend radar starts when the Anthropic key is added."}</p>
            ) : (
              <ul className="space-y-3">
                {radar.map((t) => (
                  <li key={t.id}>
                    <Link href="/ava#radar" className="block no-underline">
                      <span className="flex items-center gap-2">
                        <span className={t.stage === "emerging" || t.stage === "rising" ? "pill-red pill" : "pill"}>{t.stage.charAt(0).toUpperCase() + t.stage.slice(1)}</span>
                        {t.status === "new" && <span className="text-[11.5px] font-bold text-signal">New</span>}
                      </span>
                      <span className="mt-1 block text-[14px] font-bold leading-snug text-ink hover:text-deepred">{t.name}</span>
                      <span className="block text-[12.5px] leading-snug">{t.angle}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {setupOn < setupChecklist.length && (
            <div className="rounded-[24px] bg-peachcream p-5 sm:p-6">
              <div className="flex items-baseline justify-between">
                <p className="label text-deepred">Set-up</p>
                <p className="text-[12.5px] font-semibold text-charcoal">
                  {setupOn} of {setupChecklist.length} on
                </p>
              </div>
              <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={setupChecklist.length} aria-valuenow={setupOn} aria-label="Set-up progress">
                <span className="rounded-full bg-signal" style={{ width: `${(setupOn / setupChecklist.length) * 100}%` }} />
              </div>
              <ul className="mt-4 space-y-2.5 text-[14px]">
                {setupChecklist.map((s) => (
                  <li key={s.label} className="flex items-center gap-2.5">
                    <span aria-hidden className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${s.on ? "bg-ink text-white" : "border border-deepred text-deepred"}`}>
                      {s.on ? "✓" : ""}
                    </span>
                    <span className={s.on ? "text-ink" : ""}>{s.label}</span>
                    {!s.on && (
                      <Link href={s.href} className="ml-auto text-[12.5px] font-bold">
                        Set up
                      </Link>
                    )}
                    <span className="sr-only">{s.on ? "is on" : "is not set up"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-[24px] bg-candy p-5 sm:p-6">
            <p className="label mb-3 text-deepred">Running on its own</p>
            <ul className="space-y-2 text-[13px]">
              {activity.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate">
                    <span aria-hidden className={a.status === "failed" ? "font-bold text-signal" : "text-deepred"}>
                      {a.status === "failed" ? "✕" : a.status === "ok" ? "✓" : "·"}
                    </span>{" "}
                    <span className="text-ink">{a.job.replace(/:/g, " · ")}</span>
                    <span className="sr-only">{a.status === "failed" ? " failed" : ""}</span>
                  </span>
                  <span className="shrink-0 text-[12px]">{formatBrisbane(a.createdAt)}</span>
                </li>
              ))}
            </ul>
            <Link href="/settings#activity" className="mt-4 inline-block text-[13px] font-bold">
              {Object.keys(JOBS).length} automated jobs · full log
            </Link>
          </div>
        </aside>
      </section>

      <Pillars />

      {/* The studio map: the six stages, each listing its pages with a live count. Red is reserved for what needs the owner. */}
      <section aria-labelledby="how-title" id="how" className="scroll-mt-6">
        <div className="mb-8 text-center">
          <p className="label text-deepred">The studio</p>
          <h2 id="how-title" className="mt-2 text-[2rem] font-medium text-ink sm:text-[2.4rem]">
            How the studio <em className="text-deepred">works</em>.
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-[15px]">Six stages, from the morning&apos;s research to what you learn from it. Nothing reaches the public until you approve it.</p>
        </div>
        <ol className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <li key={g.step} id={`stage-${g.step}`} className={`${panel} flex scroll-mt-6 flex-col p-3`}>
              <div className={`rounded-[16px] p-5 ${STAGE_TONE[STAGE_NAME[g.step]].tint}`}>
                <span aria-hidden className={`flex h-12 w-12 items-center justify-center rounded-full ${STAGE_TONE[STAGE_NAME[g.step]].solid} ${STAGE_TONE[STAGE_NAME[g.step]].icon}`}>
                  <Icon name={STAGE_ICON[g.step] ?? "spark"} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[1.6rem] font-medium text-ink">
                  <span className="sr-only">Stage {g.step}: </span>
                  {g.title}
                  <em className="text-deepred">.</em>
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-snug">{g.line}</p>
              </div>
              <ul className="mx-3 mt-2 divide-y divide-[rgb(188_0_7/0.24)]">
                {g.items.map((item) => {
                  const urgent = item.status?.tone === "attention";
                  return (
                    <li key={item.href}>
                      <Link href={item.href} title={item.blurb} className="group flex items-center gap-3 py-2.5 no-underline">
                        <Icon name={ICON[item.href] ?? "spark"} className="h-[18px] w-[18px] shrink-0 text-deepred" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14.5px] font-semibold leading-tight text-ink group-hover:text-deepred">{item.title}</span>
                          <span className="block text-[12px] leading-tight text-charcoal">
                            {item.unit}
                            {item.status && !urgent ? ` · ${item.status.label}` : ""}
                          </span>
                        </span>
                        {urgent ? (
                          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-signal px-2 text-[13px] font-bold text-white lining-nums tabular-nums" aria-label={`${item.value} ${item.unit}, needs you`}>
                            {item.value}
                          </span>
                        ) : (
                          <span className="font-serif text-[1.35rem] font-medium leading-none text-ink lining-nums tabular-nums">{item.value}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <p className="mx-3 mb-3 mt-auto border-t border-[rgb(188_0_7/0.24)] pt-3 text-[12.5px] leading-snug">
                <span className="font-serif text-[1rem] italic text-deepred">Runs on its own: </span>
                {g.auto}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Channel results">
        <OverviewAnalytics db={db} />
      </section>
    </div>
  );
}
