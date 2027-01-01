/** Widen the circle: whether SBF needs paid ads, and how to try one gently. Researched 28 December 2026. No server imports. */

export const ANSWER = {
  short: "Not yet. Then small.",
  long: "You don't need ads to be known. An ad buys a glance, and women remember what a friend sent them. Once a post has already been shared by women you've never met, a little money can carry that same post further.",
};

export const READY: { id: string; ask: string; why: string }[] = [
  { id: "posts", ask: "At least nine real posts are up", why: "She'll look at your page before she follows. Give her something to read." },
  { id: "profile", ask: "Your profile says who it's for in one line", why: "An ad sends strangers there first." },
  { id: "kept", ask: "One post was shared or saved well above your usual", why: "That's the post worth paying for. Without it you'd be guessing." },
  { id: "home", ask: "There's somewhere to go next, like the Sunday note", why: "A follow is easy to forget. A letter arrives." },
  { id: "money", ask: "You've got an amount you wouldn't miss", why: "Treat the first one as paying to learn. It may bring nothing back." },
];

export const STEPS: { name: string; when: string; what: string }[] = [
  { name: "Free first", when: "Now, until every box is ticked", what: "A post every day and a letter on Sundays. Use trial Reels to show new women a post for nothing." },
  { name: "One post, one week", when: "When a post has proved itself", what: "Put a small daily amount behind that one post. Change nothing else, so you can tell what it did." },
  { name: "A little, often", when: "After three small ones you were happy with", what: "Once a month, back the post women kept most. Stop any month it isn't worth it." },
];

/** The owner's first small campaign. She sets it up and pays in Ads Manager; the studio never spends. */
export const FIRST_CAMPAIGN = {
  text: "Seven days to help the right women find your Instagram. Meta doesn't sell followers. You pay for visits to your profile, and your posts do the rest. Tick the list above first, and don't start until nine good posts are showing, three of them pinned.",
  settings: [
    ["Campaign objective", "Traffic"],
    ["Where it sends her", "Instagram profile"],
    ["Budget", "A$10 a day, Friday 8 to Thursday 14 January. A$70 at most, with an end date and a spending limit"],
    ["Who sees it", "Women, 28 to 55, in Australia. Leave interests open at first"],
    ["Cost goal", "Blank for the first week"],
    ["Identity", "simply_being_female, and the Simply Being Female Page. Never your personal account"],
    ["Ads", "Two. Leave them alone for the whole week"],
  ] as [string, string][],
  ads: [
    { name: "The picture", on: "A place for women to say it out loud.", words: "Friendship, self-worth, healing and a good laugh. Simply Being Female is a community for women who'd like somewhere honest to talk. Come as you are." },
    { name: "The Reel", on: "No worries, she typed. There were several.", words: "The things we type, and the things we mean. Honest posts for women, every day." },
  ],
  judge: [
    ["Under A$2 for each new follower", "Keep the better ad for another week, same amount."],
    ["A$2 to A$4", "Keep the better ad and change the other."],
    ["Over A$4", "Stop. Improve your pinned posts and bio, then try again."],
  ] as [string, string][],
};

export const PAY_FOR: [string, string][] = [
  ["A post women already sent to each other", "They've told you it lands."],
  ["The Sunday note", "Something free and kind she can keep."],
  ["The Real Her", "A real woman, with her yes to being in an ad as well as a post."],
  ["The next circle", "Only when the date and place are real."],
];
export const NEVER_PAY: [string, string][] = [
  ["Followers or likes", "They aren't women who care, and they make your own numbers harder to read."],
  ["Posts about violence or abuse", "An ad can turn up on a phone she shares. Keep these where she chooses to look."],
  ["Hard moments used to sell", "Never pay to find a woman on a bad day."],
  ["A post nobody responded to", "Money makes it louder. It doesn't make it better."],
];

export const RULES: { title: string; text: string; source: string; href: string }[] = [
  { title: "An ad can't say it knows her", text: "Meta doesn't allow an ad to suggest it knows someone's health, age, money worries, beliefs or identity. \"Depression getting you down?\" is on its own list of what not to write. Your everyday posts can still say these things.", source: "Meta's advertising rules", href: "https://transparency.meta.com/en-gb/policies/ad-standards/objectionable-content/privacy-violations-personal-attributes/" },
  { title: "Women's rights can count as a social issue", text: "In Australia, ads on social issues need you to confirm who you are with Meta first, and to show who paid. Plenty of SBF's subjects could count, so do this before your first one.", source: "Meta's social issue rules", href: "https://transparency.meta.com/en-gb/policies/ad-standards/SIEP-advertising/SIEP/" },
  { title: "Don't pay inside the iPhone app", text: "In 2024 Meta said boosting inside the iPhone app adds a charge of nearly a third for Apple, and that using Instagram's website avoids it. Check the total before you press pay.", source: "TechCrunch, February 2024", href: "https://techcrunch.com/2024/02/15/meta-says-it-will-pass-on-the-apple-tax-to-advertisers-paying-to-boost-posts-on-facebook-and-instagram" },
];
export const WIDEN_FACT = { text: "In Nielsen's 2015 survey across 60 countries, 83% trusted what friends and family recommend. 43% trusted ads on social media.", source: "Nielsen, 2015", href: "https://www.nielsen.com/insights/2015/global-trust-in-advertising/" };

export type AdNote = { found: string; fix: string };
const PERSONAL = /\b(?:are|if) you(?:['’]re| are)? (?:a |an |feeling |so |still )?(?:lonely|depressed|anxious|divorced|single|broke|menopausal|disabled|burnt out|burned out|overweight|grieving|struggling|in debt|gay|pregnant|over \d+|\d+ or over)\b|\bdo you (?:have|suffer|struggle)\b|\byour (?:depression|anxiety|menopause|debt|divorce|disability|diagnosis|body|weight|age|loneliness|grief)\b|\byou['’]re (?:lonely|depressed|anxious|broke|burnt out|burned out|grieving|in debt)\b|\bother (?:lonely|single|divorced|disabled|older) women\b/i;
const HARM = /\b(domestic|family|sexual) violence\b|\bcoercive control\b|\babus(?:e|ed|er|ive)\b|\bassault\b|\bsuicid\w*|\bself-harm\b|\brape[ds]?\b/i;
const ISSUE = /\b(women['’]s rights|human rights|equality|equal pay|pay gap|abortion|reproductive rights|discrimination|vote|voting|election|parliament|legislation|immigration|climate|feminis[mt]|First Nations justice)\b/i;

/** Reads the words of an ad against the rules above. A guide only: Meta makes the decision. */
export function adNotes(text: string): AdNote[] {
  const out: AdNote[] = [];
  const harm = text.match(HARM);
  if (harm) out.push({ found: `"${harm[0]}"`, fix: "Keep this one free. Don't pay to push it to her, and leave the support numbers on the post." });
  const personal = text.match(PERSONAL);
  if (personal) out.push({ found: `"${personal[0]}"`, fix: "This sounds as if the ad knows something private about her. Say what you offer instead: \"A letter for Sunday nights\"." });
  const issue = text.match(ISSUE);
  if (issue) out.push({ found: `"${issue[0]}"`, fix: "Meta may treat this as a social issue. Confirm who you are with Meta first, and show who paid." });
  return out;
}

export const TRIALS_MAX = 40;
export type AdTrial = { id: string; name: string; spent: number; reached: number; follows: number; kept: number };
export const dollars = (n: number) => `$${n.toFixed(2)}`;
export const perThousand = (t: AdTrial) => (t.spent / t.reached) * 1000;
export const perFollow = (t: AdTrial) => (t.follows ? t.spent / t.follows : null);
/** Shares and saves for every 1,000 people it reached. */
export const keptRate = (t: AdTrial) => (t.kept / t.reached) * 1000;
/** The one women kept most, once there are two to compare. A result of nothing never wins. */
export function bestTrial(all: AdTrial[]): string | null {
  if (all.length < 2) return null;
  const top = Math.max(...all.map(keptRate));
  const winners = all.filter((t) => keptRate(t) === top);
  return top > 0 && winners.length === 1 ? winners[0].id : null;
}
