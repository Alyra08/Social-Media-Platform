import data from "./resonates-data.json";

/**
 * The January 2027 study: sixty accounts, ten on each continent, and their most watched public videos.
 * Every view count comes from the saved file, so a number on the page can't drift from what was seen.
 * Titles are kept as links back to the women who made them. Nothing of theirs is copied here.
 */
export type Video = { url: string; title: string; views: number };
export type Account = { name: string; place: string; why: string; url: string; followers: number; posts: Video[] };
export type Continent = { name: string; note: string; accounts: Account[] };

export const CHECKED = "2 January 2027";
export const CONTINENTS = data as Continent[];
export const postCount = CONTINENTS.reduce((n, c) => n + c.accounts.reduce((m, a) => m + a.posts.length, 0), 0);

const short = new Intl.NumberFormat("en-AU", { notation: "compact", maximumFractionDigits: 1 });
export const views = (n: number) => short.format(n);

export type Seen = { who: string; what: string; url: string; views: number };
/** Finds a video by account and part of its title. Throws when it isn't there, so a claim can't outlive its evidence. */
function seen(who: string, part: string, what: string): Seen {
  const a = CONTINENTS.flatMap((c) => c.accounts).find((x) => x.name === who);
  const p = a?.posts.find((x) => x.title.toLowerCase().includes(part.toLowerCase()));
  if (!p) throw new Error(`No saved video for ${who}: ${part}`);
  return { who, what, url: p.url, views: p.views };
}

export type Works = { name: string; what: string; seen: Seen[] };
export const WORKS: Works[] = [
  {
    name: "Say the lonely part out loud",
    what: "The subject closest to SBF, and one of the most watched. Name the feeling first. Advice can wait.",
    seen: [seen("JoutJout Prazer", "loneliness", "on loneliness"), seen("Women's Agenda", "amplify", "a local group on loneliness and making friends")],
  },
  {
    name: "One woman, one true story",
    what: "She says who she was and what happened in her first sentence. One moment, told by the woman who lived it.",
    seen: [seen("SheThePeople", "brain tumour", "a sudden illness"), seen("SheThePeople", "lost my husband", "a young widow raising a daughter")],
  },
  {
    name: "Friendship, treated like a great love",
    what: "Old friends, lost friends, the friend who stayed. Women send these to the person they're about.",
    seen: [seen("How To Fail, Elizabeth Day", "platonic love", "the love between two friends"), seen("How To Fail, Elizabeth Day", "losing her best friend", "losing a best friend"), seen("I Said What I Said", "friendship & boundaries", "friendship and boundaries")],
  },
  {
    name: "Bodies, in plain words",
    what: "Periods, pain and menopause, said the way you'd say it to a friend. Answer one question and stop.",
    seen: [seen("Dr Cuterus", "periods tips", "help with periods"), seen("Dr Mary Claire Haver", "pain management", "pain that isn't taken seriously")],
  },
  {
    name: "A joke about an ordinary day",
    what: "Small, exact and kind. The laugh is about the day she's having, never about her.",
    seen: [seen("The Holderness Family", "organization", "trying to be organised"), seen("Tweak India", "things all moms do", "what mums do and won't admit"), seen("#IMOMSOHARD", "spanx", "two friends and some tight underwear")],
  },
  {
    name: "Her age, right at the start",
    what: "A number tells the right woman it's for her. Forty, forty-seven, fifty-one. Say it with pride, or just say it.",
    seen: [seen("The Holderness Family", "my 20s vs", "her twenties against her forties"), seen("How To Fail, Elizabeth Day", "married at 51", "getting married at 51"), seen("No Filter, Mamamia", "looks her age", "a woman who looks her age")],
  },
  {
    name: "The work at home nobody counts",
    what: "Lists beat arguments. On Facebook, one mum's post about being the keeper of everything was shared more than 72,000 times.",
    seen: [seen("SheThePeople", "housewife", "a housewife's day"), seen("Hel Mother", "cansadas de ouvir", "what mums are tired of hearing")],
  },
  {
    name: "Control, named calmly",
    what: "What it looks like early, one small sign at a time. No lecture, and somewhere to get help at the end.",
    seen: [seen("JoutJout Prazer", "lipstick", "on controlling relationships"), seen("Begin Again, Davina McCall", "gaslighting", "what gaslighting looks like"), seen("Legally Clueless", "love bombing", "how it begins")],
  },
];

export const LEFT = [
  { name: "Famous names", why: "They fill many of these lists. The views belong to the star, and they rarely become a community." },
  { name: "Numbers that were bought", why: "Shameless has a chocolate advert at 6.7 million views. Its next best video has 147,000. Judge an account by its usual post." },
  { name: "One lucky video", why: "The Female Lead's top clip has 7.5 million views and the next has 158,000. Look for the subject that works twice." },
  { name: "Her worst day as a headline", why: "Capital letters and shock do get watched. A woman's pain isn't there to stop someone scrolling." },
  { name: "Fix yourself", why: "Manifesting and habit videos are huge. SBF's year is about staying who you are." },
  { name: "Arguing with one person", why: "Call-out videos spike, then they bring the argument to your page." },
];

export { MAKE } from "./resonates-make";
