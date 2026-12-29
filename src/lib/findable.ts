/**
 * Being found: three steps every post goes through, so Instagram and its search know who to show it to.
 * One list, used in Ava's writing rules, the post editor, content approval and the studio's guide. No server imports.
 */
export const FIND_STEPS = [
  {
    id: "words",
    name: "Name it on the screen",
    where: "On-screen text and cover",
    what: "Say the subject in plain words, the ones she'd use herself. Instagram reads what's on the picture, and so does she.",
    example: "Making your own choices, without asking first.",
  },
  {
    id: "hook",
    name: "Open with the real thing",
    where: "First line, first two seconds",
    what: "Lead with the problem, the result or the part nobody says out loud. Give enough context that she knows it's about her.",
    example: "Nobody tells you how strange it feels to stop asking permission.",
  },
  {
    id: "search",
    name: "Write the line she'd search",
    where: "First sentence of the caption",
    what: "Use the sentence she'd type into the search bar about this subject. Then say the rest in your voice.",
    example: "How to stop asking permission to live your own life.",
  },
] as const;

export const FIND_RULES = `BEING FOUND (the owner's standing rule for every post, on every platform and in every format). The platform has to know who to show this to:
1. Words on the screen: name the subject in plain words in the headline, cover or on-screen text. Never only a clever line that could be about anything.
2. The hook: open with the problem, the result or the thing people don't say out loud. Context first, so she knows within one line that it's about her. No greeting, no build-up.
3. The caption: the first sentence is search space. Write the sentence the woman this is for would type into the search bar about this exact subject, in her own words and under 125 characters. Don't repeat the hook there.
Use one search sentence a post, keep it true to the subject, and never list or stuff keywords. It must still sound like SBF: if it reads like an advert, rewrite it. Say the same subject words in the first spoken line of a video and, where they're true of the picture, in the alt text.`;

/** Plain subject words from SBF's own topics. Broad on purpose: a prompt to look again, never a reason to stop a post. */
const SUBJECT =
  /\b(wom[ae]n('s)?|m[uo]ms?|mothers?|motherhood|daughters?|sisters?|girls?|lonel\w*|alone|belong\w*|friend\w*|marriage|married|husband|wife|partner\w*|relationships?|dating|divorc\w*|break-?ups?|betray\w*|trust\w*|boundar\w*|say(ing)? no|guilt\w*|asham\w*|shame|confiden\w*|self-worth|worth|burn-?out|burnt out|tired|exhaust\w*|rest(ing)?|sleep\w*|mental load|housework|(peri)?menopaus\w*|hormon\w*|bod(y|ies)|periods?|pain|doctors?|symptoms?|adhd|grief|griev\w*|loss|start(ing)? (over|again)|pay|paid|money|salary|work\w*|careers?|raise|abus\w*|violen\w*|control\w*|harass\w*|autonom\w*|choices?|choos\w*|decid\w*|decisions?|permission|independen\w*|consent\w*|rights?|equal\w*|famil\w*|parent\w*|bab(y|ies)|child\w*|kids?|age?ing|in your (20|30|40|50|60)s|after (30|40|50|60)|men|anxi\w*|stress\w*|therapy|christmas|clothes|beauty|circles?|community)\b/i;

const WARM_UP = /^(hi|hey|hello|welcome|good (morning|evening)|happy \w+day|in this (video|post|reel)|today (i|we)('m| am|'re| are|'ll| will)? (going to|want|talk)|so,? (today|i wanted)|just (a )?(quick|wanted)|let's talk about|did you know)\b/i;

/** The first sentence of a caption, or its first line when that ends sooner. */
export function firstSentence(text: string) {
  const line = text.trim().split(/\n/)[0].trim();
  return (line.match(/^.*?[.?…](?=\s|$)/)?.[0] ?? line).trim();
}
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

export type FindCheck = { id: "words" | "hook" | "search"; label: string; ok: boolean; tip: string };

/** What can be checked without guessing. Whether the hook is true and the sentence is hers stays the owner's call. */
export function findChecks(post: { onScreen?: string | null; hook: string; caption: string }): FindCheck[] {
  const screen = (post.onScreen ?? post.hook).trim();
  const hook = post.hook.trim();
  const caption = /^\[Write the caption\]/.test(post.caption) ? "" : post.caption;
  const first = firstSentence(caption);
  const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const repeats = !!first && plain(first) === plain(hook);
  return [
    { id: "words", label: "Words on the screen name the subject", ok: SUBJECT.test(screen), tip: "Name the subject in plain words on the picture, so Instagram knows who to show it to." },
    {
      id: "hook",
      label: "Hook opens with the real thing",
      ok: words(hook) >= 3 && hook.length <= 125 && !WARM_UP.test(hook),
      tip: "Open with the problem, the result or the thing nobody says out loud. No greeting first.",
    },
    {
      id: "search",
      label: "Caption starts with a line she'd search",
      ok: words(first) >= 4 && first.length <= 125 && SUBJECT.test(first) && !repeats,
      tip: repeats ? "The caption repeats the hook. Start it with the sentence she'd type into the search bar." : "Make the first sentence one she'd type into the search bar about this subject, under 125 characters.",
    },
  ];
}
