import { detectSensitive } from "./sensitive";

/** Listening at scale without losing the person: what women keep saying, a short daily routine, and making things together. */

export type Theme = { id: string; name: string; match: RegExp; answer: string; href: string; link: string };

// Read in this order, and a message counts once, so the most particular subjects come first.
export const THEMES: Theme[] = [
  { id: "leaving", name: "Leaving, or starting again", match: /\b(divorc\w*|separat\w*|left him|leaving him|he left|break ?up|broke up|start(?:ing|ed)? (?:again|over)|ex[- ]?husband|my ex)\b/i, answer: "What I wish I'd known before I started again.", href: "/reels#formats", link: "What I wish I'd known" },
  { id: "body", name: "Her body, and being believed", match: /\b(menopaus\w*|perimenopaus\w*|hormon\w*|endo\w*|period|sleep\w*|awake|body|weight|ageing|aging|pain)\b/i, answer: "Three things to write down before your appointment.", href: "/reels#starts", link: "The short, useful list" },
  { id: "money", name: "Work and money", match: /\b(boss|job|work|career|pay|paid|money|rent|promotion|raise|redundan\w*|afford)\b/i, answer: "Three sentences for asking to be paid properly.", href: "/reels#starts", link: "Say this instead" },
  { id: "load", name: "Being tired, and carrying it all", match: /\b(tired|exhaust\w*|burn(?:t|ed)? ?out|overwhelm\w*|everything myself|mental load|no time|juggl\w*|kids|the house)\b/i, answer: "You know when the milk runs out, and nobody else does.", href: "/reels#starts", link: "Me too" },
  { id: "lonely", name: "Loneliness", match: /\b(lonel\w*|alone|isolat\w*|by myself|on my own|no one to|nobody to|left out)\b/i, answer: "Three texts to send when you're lonely and don't want to say so.", href: "/reels#formats", link: "Take mine" },
  { id: "friends", name: "Friendship", match: /\b(friend\w*|bestie|sister\w*|drifted|lost touch)\b/i, answer: "You still know her birthday, and you still don't text.", href: "/reels#starts", link: "Me too" },
  { id: "worth", name: "Being too much, or not enough", match: /\b(too much|not enough|good enough|confiden\w*|tone it down|too loud|too old|too sensitive|people[- ]pleas\w*|say(?:ing)? no|guilt\w*|imposter)\b/i, answer: "\"Strong women don't need anyone.\"", href: "/reels#formats", link: "What you were told, and what's true" },
  { id: "family", name: "Family and mothering", match: /\b(mum\w*|mother\w*|daughter\w*|sons?|child\w*|parent\w*|family|christmas|in[- ]laws?)\b/i, answer: "For the woman eating Christmas lunch in her car.", href: "/reels#starts", link: "For one woman" },
];

const WISH = /\b(wish|hope|want|would love|i'?d love|dream|need|looking for|how do (?:i|you)|where can i)\b/i;

export type Heard = { theme: Theme; count: number; worries: string[]; wishes: string[] };
export type Listening = { read: number; heard: Heard[]; other: number; careful: number };

/** One comment a line. Anything sensitive is counted and never quoted back, because it isn't content. */
export function listen(text: string): Listening {
  const lines = [...new Set(text.split(/\n+/).map((l) => l.trim()).filter((l) => l.split(/\s+/).length > 2))].slice(0, 300);
  const by = new Map<string, Heard>();
  let other = 0;
  let careful = 0;
  for (const l of lines) {
    if (detectSensitive(l)) {
      careful++;
      continue;
    }
    const theme = THEMES.find((t) => t.match.test(l));
    if (!theme) {
      other++;
      continue;
    }
    const h = by.get(theme.id) ?? { theme, count: 0, worries: [], wishes: [] };
    h.count++;
    const list = WISH.test(l) || l.endsWith("?") ? h.wishes : h.worries;
    if (list.length < 3) list.push(l);
    by.set(theme.id, h);
  }
  return { read: lines.length, heard: [...by.values()].sort((a, b) => b.count - a.count), other, careful };
}

/** Fifteen minutes a day with people, not posts. */
export const ROUTINE = [
  { minutes: 5, name: "Your own women first", what: "Answer whoever wrote since yesterday. Hard messages before happy ones." },
  { minutes: 6, name: "Three posts by other women", what: "A real sentence on each. If you have nothing to add, choose another." },
  { minutes: 2, name: "One woman you remember", what: "Go back to someone and ask how it went." },
  { minutes: 2, name: "Write one thing down", what: "The line that stayed with you, in her words. It may be Monday's post, with her yes." },
];

export const WHERE_SHE_IS = [
  "Women's health and menopause educators",
  "Local mothers' and neighbourhood groups",
  "Book clubs, and authors who write about women's lives",
  "Women who write about divorce and starting again",
  "Carers' and grief communities",
  "Community centres, libraries and women's circles near Brisbane",
  "Women's money and career educators",
  "Neurodivergent women who write about being diagnosed late",
  "Domestic violence services: share their posts, and leave their comments to them",
  "Women who make you laugh",
];

/** Making something with another woman. Both names go on it, and both agree to the final cut. */
export const TOGETHER = [
  { name: "Two answers", what: "The same question, answered by each of you.", who: "Film your own half. Whoever asks does the edit.", ask: "Would you answer one question on camera, and I'll answer it too?" },
  { name: "What I'd tell you", what: "She gives you one line of advice, and you give her one.", who: "One call, recorded with both of you agreeing.", ask: "Could we swap one piece of advice each, about ten minutes on a call?" },
  { name: "The letter, read aloud", what: "She reads a letter you wrote, or you read hers.", who: "The reader films. The writer checks the caption.", ask: "I wrote something that sounds like your voice. Would you read it?" },
  { name: "Ask someone who knows", what: "A nurse, counsellor or lawyer answers three questions from your women.", who: "You film the questions. She films the answers, and checks the facts.", ask: "My readers keep asking about this. Would you answer three questions for them?" },
];
