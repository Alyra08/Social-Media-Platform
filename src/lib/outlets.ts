import type { Db } from "@/db/client";
import { getSetting, setSetting } from "./system";

/** Places that publish women's own stories. Every "open" outlet was read on its own submission page on the date below. */
export const OUTLETS_CHECKED = "27 December 2026";

export const REGIONS = ["Australia", "Europe", "America", "Asia", "Online, from anywhere"] as const;
export type Region = (typeof REGIONS)[number];

/** What the outlet's own page says about AI. "unsaid" means the page read doesn't mention it, not that it's allowed. */
export type AiRule = "none" | "unsaid";

export type Outlet = {
  id: string;
  name: string;
  region: Region;
  place: string;
  wants: string;
  length: string;
  pay: string;
  send: string;
  ai: AiRule;
  /** Something she should know before sending. */
  note?: string;
  href: string;
};

export const OUTLETS: Outlet[] = [
  // Australia
  { id: "wellbeing", name: "WellBeing", region: "Australia", place: "Magazine and website", wants: "First-person essays about a personal challenge and the steps you took towards healing.", length: "800 to 1,500 words", pay: "Not stated", send: "The finished essay by email, as a Word document with a short bio.", ai: "unsaid", href: "https://www.wellbeing.com.au/real-life-experience-submissions" },
  { id: "big-issue", name: "The Big Issue Australia", region: "Australia", place: "Fortnightly magazine", wants: "Personal essays with hope, humour and heart. New writers are welcome.", length: "850 words for My Word, the personal essay page", pay: "$200 for My Word", send: "The finished essay by email, as a Word document and pasted into the message.", ai: "unsaid", note: "For all readers, not only women.", href: "https://thebigissue.org.au/assets/uploads/2025/11/Contributor-Guidelines_112025.pdf" },
  { id: "refinery29-au", name: "Refinery29 Australia", region: "Australia", place: "Website", wants: "Stories for young Australian women, with a clear reason to run them now.", length: "You suggest it", pay: "Agreed with the editor", send: "A pitch through their form.", ai: "unsaid", href: "https://www.refinery29.com/en-au/how-to-pitch-refinery29-australia" },
  { id: "peppermint", name: "Peppermint", region: "Australia", place: "Magazine and website", wants: "Hopeful stories on social justice, First Nations voices, style and sustainability.", length: "Agreed with the editor", pay: "Ask first", send: "A pitch by email. Read the magazine before you write.", ai: "unsaid", href: "https://peppermintmag.com/submissions/" },
  // Europe
  { id: "stylist", name: "Stylist", region: "Europe", place: "UK magazine and website", wants: "Real-life stories they wouldn't come across elsewhere, with a feminist angle and a reason to run now.", length: "A pitch of two to three paragraphs", pay: "Not stated", send: "A pitch by email, early in the week.", ai: "unsaid", note: "Written for freelance journalists, and they get hundreds of pitches a day.", href: "https://www.stylist.co.uk/life/writer-journalist-freelance-career-women-stories-how-to-pitch-an-article/217237" },
  { id: "shado", name: "shado", region: "Europe", place: "UK magazine and website", wants: "Lived experience of social issues. First-time writers are supported.", length: "A pitch first, then usually 1,200 to 1,800 words", pay: "From £100", send: "A pitch by email with a short introduction.", ai: "none", href: "https://shado-mag.com/pitching-guidelines/" },
  { id: "mslexia", name: "Mslexia", region: "Europe", place: "UK magazine for women who write", wants: "Memoir, short pieces and articles by women. There are more than 20 ways in.", length: "From a few lines to 3,000 words", pay: "Check each call", send: "Through the open calls on their page.", ai: "unsaid", href: "https://mslexia.co.uk/submit-your-work/" },
  // America
  { id: "huffpost", name: "HuffPost Personal", region: "America", place: "US website", wants: "True first-person stories: identity, health, relationships, family, work, body image.", length: "A pitch first", pay: "Paid, amount not stated", send: "A pitch by email.", ai: "unsaid", href: "https://www.huffpost.com/static/how-to-pitch-huffpost" },
  { id: "newsweek", name: "Newsweek, My Turn", region: "America", place: "US magazine and website", wants: "A strong personal story, ideally linked to something in the news.", length: "600 to 2,500 words", pay: "Unpaid", send: "A pitch or a draft by email, with a bio and photos you own.", ai: "unsaid", note: "For all readers, not only women.", href: "https://www.newsweek.com/my-turn-reader-submissions-guide-1889276" },
  { id: "honest-talk", name: "The Honest Talk", region: "America", place: "Canadian website", wants: "Honest essays from women: hard times, identity, everyday courage.", length: "600 to 800 words", pay: "Not stated", send: "The finished essay by email.", ai: "unsaid", href: "https://www.thehonesttalk.ca/essays/" },
  { id: "midstory", name: "Midstory", region: "America", place: "US online magazine for women in midlife", wants: "The messy, unfinished truth of starting over, speaking up and facing what you avoided.", length: "900 to 2,500 words", pay: "US$25", send: "The finished essay by email. You need a free subscription.", ai: "none", note: "The page shows their spring call, so check what's open now.", href: "https://midstory.substack.com/p/call-for-submissions" },
  { id: "midst", name: "The Midst", region: "America", place: "US website for women over 40", wants: "Well-made stories about life after 40. They also run a series women answer anonymously.", length: "Agreed with the editor", pay: "Unpaid", send: "A pitch by email, or their private questionnaire.", ai: "unsaid", note: "They take stories you've already published on your own blog.", href: "https://themidst.substack.com/p/the-midst-submission-guidelines" },
  { id: "herstry", name: "HerStry", region: "America", place: "US website", wants: "True personal essays from women, on any subject.", length: "500 to 3,000 words", pay: "US$10", send: "Through their online form.", ai: "none", note: "It costs US$3 to send one, except on one free weekend a month.", href: "https://herstryblg.com/submit-a-story1" },
  { id: "healthywomen", name: "HealthyWomen", region: "America", place: "US non-profit website", wants: "Health stories from women aged 35 to 64. A professional writer interviews you and writes it.", length: "800 to 1,000 words, written for you", pay: "Not stated", send: "Through their online form.", ai: "unsaid", href: "https://www.healthywomen.org/share-your-story" },
  { id: "scary-mommy", name: "Scary Mommy", region: "America", place: "US website for mothers", wants: "Personal essays on motherhood, marriage, health and family life.", length: "A pitch only, no full drafts", pay: "Not stated", send: "A pitch through their form.", ai: "unsaid", href: "https://www.scarymommy.com/lifestyle/how-to-pitch-scary-mommy" },
  { id: "ms", name: "Ms. magazine", region: "America", place: "US feminist magazine and website", wants: "Issues affecting women, written by someone with expertise in them.", length: "About 800 words", pay: "Varies in print, usually unpaid online", send: "A pitch or finished piece by email, with two or three published pieces.", ai: "unsaid", note: "Better once you have a few pieces published.", href: "https://msmagazine.com/submissions/" },
  // Asia
  { id: "eshe", name: "eShe", region: "Asia", place: "Indian website on women and peace", wants: "First-person stories and opinion. South Asian women and women with family there come first.", length: "800 to 1,200 words", pay: "Not stated", send: "A pitch or finished piece by email, with a bio and photo.", ai: "none", note: "You give them exclusive rights for good, so don't send a story you want to use again.", href: "https://eshe.in/submission-guidelines/" },
  { id: "about-her", name: "AboutHer", region: "Asia", place: "Indian website", wants: "Personal essays, interviews and wellbeing pieces about women's lives.", length: "800 to 1,500 words", pay: "Not stated", send: "The finished piece by email, with a short bio.", ai: "unsaid", href: "https://aboutherbysangeeta.com/write-for-us/" },
  { id: "manushi", name: "Manushi", region: "Asia", place: "Indian journal", wants: "Writing on women, family and society in India. New writers get the same attention as known ones.", length: "Not stated", pay: "Not stated", send: "The finished piece by email.", ai: "unsaid", note: "Only for a story with a strong link to India.", href: "https://manushi.in/write-for-manushi/" },
  // Online
  { id: "world-pulse", name: "World Pulse", region: "Online, from anywhere", place: "Global women's community", wants: "Women posting in their own words, from any country.", length: "Your choice", pay: "Unpaid", send: "Join, then post it yourself.", ai: "unsaid", href: "https://www.worldpulse.org/" },
  { id: "everyday-sexism", name: "The Everyday Sexism Project", region: "Online, from anywhere", place: "Global story collection", wants: "Women's experiences of sexism, large or small. You can use a made-up name.", length: "Your choice", pay: "Unpaid", send: "Through the form on the front page.", ai: "unsaid", note: "The front page shows stories of rape and assault. Take care when you open it.", href: "https://everydaysexism.com/" },
];

/** Worth a look, but their own page couldn't be read or doesn't settle it. */
export const TO_CHECK: { name: string; region: Region; why: string; href: string }[] = [
  { name: "Women's Agenda", region: "Australia", why: "Has a contributor page. Its focus is women and work.", href: "https://womensagenda.com.au/uncategorised/want-to-contribute/" },
  { name: "Mamamia", region: "Australia", why: "Its guidelines say it doesn't publish contributions from unknown sources, so contact them first.", href: "https://help.mamamia.com.au/en-US/editorial-guidelines-469854" },
  { name: "that's life!", region: "Australia", why: "Runs real-life stories every issue. We couldn't find its form for sending one.", href: "https://www.thatslife.com.au/" },
  { name: "Happiful", region: "Europe", why: "UK mental health magazine with a contributor page.", href: "https://happiful.com/contributor-guidelines" },
  { name: "openDemocracy 50.50", region: "Europe", why: "Takes first-person pitches on gender, but its guide dates from 2017.", href: "https://www.opendemocracy.net/en/write-for-opendemocracy-5050/" },
  { name: "Feminism in India", region: "Asia", why: "Takes pitches from guest writers.", href: "https://feminisminindia.com/submission-guidelines/" },
  { name: "Magdalene", region: "Asia", why: "Indonesian feminist magazine in English and Indonesian.", href: "https://magdalene.co/" },
  { name: "Savvy Tokyo", region: "Asia", why: "For international women living in Japan.", href: "https://savvytokyo.com/" },
  { name: "Tiny Buddha", region: "Online, from anywhere", why: "Large healing and self-worth website that runs readers' stories.", href: "https://tinybuddha.com/" },
  { name: "Her Secret Identity", region: "Online, from anywhere", why: "Instagram account that has shared women's secrets, anonymously if they like. Check it's still active.", href: "https://www.instagram.com/hersecretidentity/" },
];

export type OutletStatus = "sent" | "published";
const IDS = new Set(OUTLETS.map((o) => o.id));

export async function getOutletMarks(db: Db): Promise<Record<string, OutletStatus>> {
  const saved = await getSetting(db, "outlets");
  return Object.fromEntries(Object.entries(saved).filter(([id, s]) => IDS.has(id) && (s === "sent" || s === "published")));
}

/** Remember where a story has gone; null clears it. */
export async function setOutletMark(db: Db, id: string, status: OutletStatus | null) {
  if (!IDS.has(id)) throw new Error("That outlet isn't on the list.");
  if (status !== null && status !== "sent" && status !== "published") throw new Error("Choose sent or published.");
  const next = await getOutletMarks(db);
  if (status) next[id] = status;
  else delete next[id];
  await setSetting(db, "outlets", next);
}

/** Podcasts that ask women to come on or send a story. Each page was read on the date below. */
export const PODCASTS_CHECKED = "28 December 2026";
export const PODCASTS: { id: string; name: string; who: string; wants: string; how: string; fit: string; href: string }[] = [
  { id: "love-stories", name: "Love Stories", who: "The Australian Women's Weekly", wants: "Love in all its forms: a partner, a friend, family, a community, a cause.", how: "By email. The address is on their page.", fit: "A friendship that held you up. It suits February's subject.", href: "https://www.womensweekly.com.au/love-stories-podcast/" },
  { id: "herstory", name: "HerStory", who: "Australian Ladies in Business Initiative", wants: "Women in business across Australia, telling how they got there.", how: "An application form on their page.", fit: "Why you started SBF, once it has a few months behind it.", href: "https://alibi.net.au/podcast/" },
];
/** A short note to a host. She writes it, and sends it, herself. */
export const PODCAST_NOTE = [
  "One line about an episode of theirs you listened to, and what stayed with you.",
  "The one story you'd tell, in two sentences.",
  "What their listener could do or feel by the end.",
  "Who you are, in one line. No list of achievements.",
  "When you're free, and thank you.",
];
