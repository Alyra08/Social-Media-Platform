/** The daily check against the web: its shapes, its labels, and the first one, researched by hand on 28 December 2026. */

export const VERDICTS = ["on-track", "adjust", "missing"] as const;
export type Verdict = (typeof VERDICTS)[number];
export const VERDICT_LABEL: Record<Verdict, string> = { "on-track": "On track", adjust: "Adjust", missing: "Missing" };

/** Every check looks at both: what matters to her, and how she comes across SBF at all. */
export const AREAS = ["women", "found"] as const;
export type Area = (typeof AREAS)[number];

export type Finding = {
  id: string;
  area: Area;
  topic: string;
  found: string; // what the web says, with who said it
  change: string; // what to do about it
  verdict: Verdict;
  forAva: string; // one line that steers new drafts
  link?: { label: string; href: string };
  sources: { title: string; url: string }[];
};
/** One short dot point, always resting on a finding that has a source. */
export type Point = { text: string; about: string };
export type Check = { day: string; summary: string; findings: Finding[]; points?: Point[] };

/** The few things the owner needs to know, as dot points. Checks saved before these existed use their own findings. */
export function keyPoints(check: Check, hidden: string[] = []): Point[] {
  const all = check.points?.length
    ? check.points
    : check.findings.filter((f) => f.verdict !== "on-track").map((f) => ({ text: `${f.topic}. ${f.change.match(/^.*?[.?](?=\s|$)/)?.[0] ?? f.change}`, about: f.id }));
  return all.filter((p) => !hidden.includes(p.about)).slice(0, 6);
}

export const PLACES = {
  design: { label: "Design studio", href: "/create" },
  article: { label: "Articles", href: "/website" },
  reels: { label: "Reels and Stories", href: "/reels" },
  bank: { label: "Content bank", href: "/bank" },
  planner: { label: "Planner", href: "/planner" },
  profile: { label: "Your profile", href: "/profile" },
  month: { label: "This month's plan", href: "/strategy#now" },
} as const;
/** One platform gets the closest look each day, so all of them are covered every week (Sunday first). */
export const PLATFORM_FOCUS = [
  "Pinterest: what women are searching for and saving, and how pins are found",
  "Instagram: how posts, Reels, Stories and search are ranked, and any new feature or rule",
  "Google and AI answers: search ranking updates, helpful content, AI Overviews, and what helps a small site get found",
  "TikTok: ranking, search, sounds, formats and rule changes",
  "Facebook and Threads: groups, recommendations and conversations",
  "YouTube and podcasts: Shorts, search, and how women find longer listening",
  "LinkedIn, newsletters and Substack: reach, subject lines and what readers keep opening",
] as const;

export type Place = keyof typeof PLACES;

/** How far to trust a finding, worked out from who published it, never from what the research says about itself. */
export function strength(sources: { url: string }[]): "strong" | "several" | "single" {
  const hosts = sources.map((s) => {
    try {
      return new URL(s.url).hostname.replace(/^www\./, "").toLowerCase();
    } catch {
      return "";
    }
  });
  if (hosts.some((h) => /(^|\.)(gov|edu)(\.[a-z]{2})?$|\.ac\.uk$|(^|\.)(who\.int|jeanhailes\.org\.au|ourwatch\.org\.au|anrows\.org\.au|beyondblue\.org\.au|developers\.google\.com|status\.search\.google\.com|about\.instagram\.com|newsroom\.tiktok\.com|newsroom\.pinterest\.com|about\.fb\.com)$/.test(h))) return "strong";
  return new Set(hosts.filter(Boolean)).size > 1 ? "several" : "single";
}
export const STRENGTH_LABEL = { strong: "Official, research or the platform itself", several: "More than one source", single: "One source, so treat it as a hint" } as const;

export const FIRST_CHECK: Check = {
  day: "2026-12-28",
  points: [
    { text: "Most women reading have made a resolution. Don't make them feel silly for it.", about: "2026-12-28-resolutions" },
    { text: "Instagram works best with five hashtags at most. The words in your first line matter more.", about: "2026-12-28-hashtags" },
    { text: "Real people and original posts are what stand out. Film Friday's post yourself.", about: "2026-12-28-human" },
    { text: "Google rewards lived experience. Write January's article from your own life.", about: "2026-12-28-google" },
    { text: "Women want plain health facts with a source. Try one on a Wednesday.", about: "2026-12-28-health" },
  ],
  summary: "Your themes hold up. Two changes this week: say \"no resolutions\" without making her feel silly for having one, and use her words in captions instead of more hashtags.",
  findings: [
    {
      id: "2026-12-28-resolutions",
      area: "women",
      topic: "No resolutions",
      found: "72% of 1,009 Australians asked by Finder in December have a resolution for 2027. In a survey of 1,200 US women, 40% of those making one want to feel like themselves again, and 16% want to feel slimmer. That one was run by a company that sells hormone tests.",
      change: "Keep the theme, soften the way in. Most of the women reading will have made a resolution, so start with what's underneath it: wanting to feel like herself again.",
      verdict: "adjust",
      forAva: "Most women reading have made a New Year's resolution. Never mock or scold that. Speak to the wish underneath it: to feel like herself again.",
      link: PLACES.month,
      sources: [
        { title: "Finder, December 2026", url: "https://www.finder.com.au/news/new-year-resolutions-2027" },
        { title: "Mira, December 2026", url: "https://www.prnewswire.com/news-releases/mira-survey-finds-83-of-women-want-to-understand-their-bodies-better-in-2027-signaling-a-shift-in-new-years-resolutions-302969390.html" },
      ],
    },
    {
      id: "2026-12-28-body",
      area: "women",
      topic: "Body pressure in January",
      found: "In the same Finder survey, 28% of women plan to lose weight in 2027, compared with 17% of men.",
      change: "January has nothing for her about this yet. Add one gentle post for the woman being told her body is the problem again. No diets, no tips on how to look.",
      verdict: "missing",
      forAva: "In January many women feel pressure to lose weight. Be kind about bodies: no diets, no appearance tips, no before and after.",
      link: PLACES.design,
      sources: [{ title: "Finder, December 2026", url: "https://www.finder.com.au/news/new-year-resolutions-2027" }],
    },
    {
      id: "2026-12-28-lonely",
      area: "women",
      topic: "Loneliness",
      found: "16% of Australian women and 15% of men reported being lonely in 2024, about one woman in six. Separate research from the University of Sydney found lasting loneliness rose from 6.3% to 8.4% between 2002 and 2023.",
      change: "Nothing to change. December's theme is right, and \"one in six\" is the safest figure to use. It isn't mainly a women's problem, so don't say it is.",
      verdict: "on-track",
      forAva: "If a post gives a loneliness figure, use about one in six Australian women (AIHW, 2024). Don't claim women are far lonelier than men.",
      sources: [
        { title: "AIHW, May 2026", url: "https://www.aihw.gov.au/mental-health/topic-areas/social-isolation-and-loneliness" },
        { title: "University of Sydney, September 2026", url: "https://www.sydney.edu.au/news-opinion/news/2026/09/15/social-isolation-in-australia-has-doubled-over-two-decades-new-study-finds.html" },
      ],
    },
    {
      id: "2026-12-28-human",
      area: "found",
      topic: "Real people, original posts",
      found: "Instagram's head says original posts from the person who made them get priority, and that ranking looks at whether someone would share a post with a friend. In Sprout Social's 2026 report, 32% of people put content made by humans first.",
      change: "Friday's \"I'll go first\" is your strongest post on both counts. Film it yourself, in your own words, even when it's imperfect.",
      verdict: "on-track",
      forAva: "Favour original posts built on the founder's own words, made to be sent to one friend. Leave placeholders for real details and never invent a personal story.",
      link: PLACES.reels,
      sources: [
        { title: "Social Media Today, September 2026", url: "https://www.socialmediatoday.com/news/instagram-chief-shares-algorithm-insights-and-posting-tips/831326/" },
        { title: "Sprout Social, December 2026", url: "https://sproutsocial.com/insights/brand-authenticity/" },
      ],
    },
    {
      id: "2026-12-28-health",
      area: "women",
      topic: "Health facts women haven't been told",
      found: "Only one in six women knew that dementia is the leading cause of death for Australian women, according to Jean Hailes for Women's Health in May 2026.",
      change: "Try one plain health fact as a Wednesday \"Use this tonight\" card, with the source on the card and a nudge to talk to her GP.",
      verdict: "missing",
      forAva: "Health posts: one plain fact, the source named, and a suggestion to talk to a GP. Never advice or alarm.",
      link: PLACES.bank,
      sources: [{ title: "Jean Hailes, May 2026", url: "https://www.jeanhailes.org.au/articles/most-women-unaware-dementia-is-the-leading-cause-of-death/" }],
    },
    {
      id: "2026-12-28-hashtags",
      area: "found",
      topic: "Five hashtags, and words she'd type",
      found: "Instagram has allowed five hashtags a post since December 2025, down from 30. Its own advice, quoted by Julexis, is to put keywords and hashtags in the caption, not the comments, so a post can be found in search.",
      change: "Put the words she'd type in the first line, then up to five hashtags. The studio's caption writer now stops at five for Instagram.",
      verdict: "adjust",
      forAva: "On Instagram, put the words a woman would type in the first line of the caption, in a natural sentence, and use five hashtags at most.",
      link: PLACES.profile,
      sources: [{ title: "Julexis, October 2026", url: "https://julexis.com/en/journal/instagram-hashtag-limit-2026" }],
    },
    {
      id: "2026-12-28-google",
      area: "found",
      topic: "Google rewards lived experience",
      found: "Google's December ranking update took nearly 24 days, and a January 2027 one is already listed. Its guidance favours first-hand experience and named authors, and warns against changing a page's date to make it look fresh. AI answers need nothing extra, only a page Google can find and show.",
      change: "Write January's article from your own life, with your name on it. Ignore anyone selling special tricks for AI search. When the website is public, set up Google Search Console.",
      verdict: "on-track",
      forAva: "Articles: lead with first-hand experience, answer one real question plainly, name the author, and link every fact to its source.",
      link: PLACES.article,
      sources: [
        { title: "Google, ranking history", url: "https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history" },
        { title: "Google, helpful content", url: "https://developers.google.com/search/docs/fundamentals/creating-helpful-content" },
        { title: "Google, AI features", url: "https://developers.google.com/search/docs/appearance/ai-features" },
      ],
    },
    {
      id: "2026-12-28-where",
      area: "found",
      topic: "Where your women are",
      found: "In Australia, women are 53.7% of the adults adverts can reach on Instagram and 43.1% on TikTok. Facebook is close to even at 50.4%. These are advertising estimates, not counts of people.",
      change: "Nothing to change. Instagram first is right. Share each Reel to TikTok as well, but don't make anything only for it yet.",
      verdict: "on-track",
      forAva: "Write for Instagram first, then adapt for other platforms.",
      sources: [{ title: "DataReportal, Digital 2027 Australia", url: "https://datareportal.com/reports/digital-2027-australia" }],
    },
    {
      id: "2026-12-28-series",
      area: "found",
      topic: "A series beats a one-off",
      found: "TikTok's 2027 forecast tells brands to make recurring series and answer comments with a video, so people have somewhere to go after the first view. It's TikTok's own advice to advertisers, reported by PPC Land.",
      change: "Your three series already do this. Add one habit: answer a real comment with a short video, after she says yes.",
      verdict: "on-track",
      forAva: "Where it fits, make the post part of a named series and point to the next one.",
      link: PLACES.reels,
      sources: [{ title: "PPC Land, December 2026", url: "https://ppc.land/three-seconds-of-fame-is-over-tiktok-tells-brands-in-its-2027-forecast/" }],
    },
  ],
};
