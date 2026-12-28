import { checkBrandCopy } from "./brand/check";
import type { Note } from "./reels";

/** Twelve things a woman sees in her first ten seconds on the profile. In the order worth fixing them. No server imports. */
export const PROFILE_CHECKS: { id: string; name: string; good: string; href?: string; link?: string }[] = [
  { id: "face", name: "A clear photo of you", good: "Your face, close up and in good light. She's deciding whether to trust a person." },
  { id: "first-line", name: "A first line about her", good: "Say who it's for and how it feels to be here, before anything about you." },
  { id: "name", name: "A name she'd search for", good: "The name field shows up in search. Add a few plain words after yours, such as \"women and friendship\"." },
  { id: "link", name: "One link that works", good: "Send her to the Sunday note. Tap it yourself, signed out, on your phone.", href: "/website/newsletter", link: "Sunday note" },
  { id: "pin-who", name: "Pinned: who this is for", good: "A stranger should recognise herself in it." },
  { id: "pin-story", name: "Pinned: your story", good: "You, to camera, with the lonely-in-a-full-room story." },
  { id: "pin-note", name: "Pinned: the Sunday note", good: "What it is, when it comes and what it costs her, which is nothing." },
  { id: "covers", name: "Covers she can read", good: "Look at your last nine posts at arm's length. Every cover should make sense in six words or fewer.", href: "/planner?view=grid", link: "Preview your grid" },
  { id: "support", name: "Support she can find fast", good: "A highlight with 1800RESPECT (1800 737 732), Lifeline (13 11 14) and 000 for emergencies." },
  { id: "highlights", name: "Highlights with plain names", good: "Three or four is enough: start here, support, circles, your words." },
  { id: "contact", name: "A way to reach you", good: "An email button, and when you usually reply. She shouldn't have to wonder." },
  { id: "recent", name: "A sign you're here", good: "Something posted, or answered, in the past week." },
];
export const PROFILE_IDS = new Set(PROFILE_CHECKS.map((c) => c.id));

/** Words a woman might type when she can't sleep. Ideas to try, not measured search numbers. */
export const SEARCH_WORDS = [
  { words: "lonely in my marriage", subject: "Loneliness" },
  { words: "how to make friends in your 40s", subject: "Friendship" },
  { words: "starting over at 45", subject: "Starting again" },
  { words: "perimenopause symptoms nobody talks about", subject: "Her body" },
  { words: "mental load examples", subject: "Carrying it all" },
  { words: "how to say no without feeling guilty", subject: "Saying no" },
  { words: "late diagnosed ADHD women", subject: "Finding out late" },
  { words: "how to ask for a pay rise", subject: "Work and money" },
  { words: "betrayal trauma recovery", subject: "After betrayal" },
  { words: "women's circle Brisbane", subject: "Meeting in person" },
];

export const WORD_PLACES = [
  { name: "Your name field", how: "Two or three plain words after your name. Change it rarely." },
  { name: "The first line of the caption", how: "Use her words, the way she'd say them." },
  { name: "On the screen", how: "In the first second of a Reel, and on the cover." },
  { name: "Said out loud", how: "Say the words in the first sentence, so the captions carry them too." },
  { name: "The picture description", how: "Describe the picture for a woman who can't see it. Use the words only if they're true of it." },
];

/** One sentence that says who SBF is for. Drafts to choose from; the fixed tagline in the brand brief stays as it is. */
export const SENTENCES: { text: string; good: string; less: string; use: string }[] = [
  { text: "Honest company for women at a turning point.", good: "The clearest. A stranger understands it in one read.", less: "It doesn't have your humour yet.", use: "The first line of your bio" },
  { text: "For women who've been told to soften it, shrink it or wait.", good: "The most like you. She'll know which of the three was hers.", less: "It says who, not what, so follow it with the Sunday note.", use: "A pinned post, and the top of the letter" },
  { text: "For the woman everybody rings and nobody asks.", good: "The one she'd send to a friend.", less: "Narrower. It leaves out women who don't see themselves that way.", use: "A cover, or a Thursday carousel" },
  { text: "A place to say it out loud, with women who'll stay for the answer.", good: "It tells her what happens here.", less: "Longer than the others.", use: "An invitation to a circle" },
];

/** Instagram allows this many characters in a bio. */
export const BIO_LIMIT = 150;

export function checkBio(text: string): Note[] {
  const t = text.trim();
  if (!t) return [];
  const first = t.split("\n")[0];
  return [
    t.length > BIO_LIMIT ? { ok: false, text: `${t.length - BIO_LIMIT} characters too long for Instagram.` } : { ok: true, text: `It fits, with ${BIO_LIMIT - t.length} characters to spare.` },
    /\b(?:you|your|women|woman|her|she)\b/i.test(first) ? { ok: true, text: "The first line is about her." } : { ok: false, text: "Put her in the first line: you, or women who." },
    /\b(?:note|link|letter|read|join|sunday|below)\b/i.test(t) ? { ok: true, text: "It says what to do next." } : { ok: false, text: "Tell her what the link is, such as \"The Sunday note, below\"." },
    (t.match(/[|•·]/g) ?? []).length > 2 ? { ok: false, text: "It reads like a list of titles. One warm sentence says more." } : { ok: true, text: "It reads like a person wrote it." },
    ...checkBrandCopy({ caption: t }).map((i) => ({ ok: false, text: i.detail.replace(" in caption", "") })),
  ];
}

/** Settings inside Instagram itself. The studio can't see or change these, so there is nothing to tick. */
export const APP_SETTINGS = [
  { name: "Let search engines show your posts", set: "On", why: "A woman searching Google late at night can find you. Leave it off if you'd rather only people on Instagram did.", where: "Account privacy" },
  { name: "Upload at the highest quality", set: "On", why: "Small writing on a carousel stays readable.", where: "Media quality" },
  { name: "Account suggestions", set: "On", why: "Lets Instagram suggest you beside accounts like yours. The cost is that your visitors see similar accounts too.", where: "Edit profile" },
  { name: "Hidden words", set: "On", why: "Hides cruel comments and messages, for you and for the women reading. Add your own words to the list.", where: "Search settings for \"hidden words\"" },
  { name: "The AI label", set: "When it's true", why: "If a picture or video was made or changed a lot by AI, say so. Trust is the whole point.", where: "On the post, or Edit profile" },
];
