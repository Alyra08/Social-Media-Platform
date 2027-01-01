import { currentPhase, MONTH_LOOP, RHYTHM, type Phase } from "./strategy-plan";
import { checkBrandCopy } from "./brand/check";

/**
 * Reels and hooks: the craft of a strong first line, short scripts and readable captions, fitted to the strategy.
 * What the strategy rules out (keyword-comment bait, countdowns, shame) is left out here on purpose.
 * No database or server imports, so the page's checker runs in the browser and nothing typed there is sent anywhere.
 */

/* ───────────── Ways to start ───────────── */

export type Shape = { id: string; name: string; shape: string; example: string; onScreen: string; use: string; care: string; match: RegExp };

export const SHAPES: Shape[] = [
  { id: "me-too", name: "Me too", shape: "You [tiny thing she does in private].", example: "You sit in the car for ten minutes before you go inside.", onScreen: "Ten minutes in the driveway", use: "Monday. She feels seen before she knows who you are.", care: "Describe the moment, never what's wrong with her.", match: /^you\b/i },
  { id: "go-first", name: "I'll go first", shape: "I [the true thing you'd usually leave out].", example: "I told everyone I was fine for [how long].", onScreen: "I wasn't fine", use: "Friday, to camera. Trust comes from you going first.", care: "Only what you've finished hurting from, and only what's yours to tell.", match: /^i(?:'|’|\b)/i },
  { id: "nobody-says", name: "The part nobody says", shape: "Nobody tells you [the quiet, hard part].", example: "Nobody tells you how lonely a good marriage can feel.", onScreen: "Lonely, and married", use: "Opening a subject women think is only theirs.", care: "If everyone already says it, choose something truer.", match: /^(?:nobody|no one)\b/i },
  { id: "allowed", name: "Permission", shape: "You're allowed to [thing she feels guilty about].", example: "You're allowed to miss a friend you chose to leave.", onScreen: "You can miss her", use: "Relief. Women save these and come back to them.", care: "Follow it with something she can hold on to, not only the line.", match: /\ballowed to\b|\byou don(?:'|’)t (?:have|need) to\b/i },
  { id: "question", name: "One honest question", shape: "[A question she could answer in one line]?", example: "When did you last feel lonely with people in the room?", onScreen: "When did you last feel lonely?", use: "Week 1 of the month. Answer it yourself first.", care: "It has to be safe to answer in public.", match: /\?["”]?$/ },
  { id: "her-words", name: "What she hears", shape: "\"[What people say to her].\" What she hears is [this].", example: "\"You're so strong.\" What she hears is: you don't need help.", onScreen: "\"You're so strong\"", use: "Naming a small hurt without blaming anyone.", care: "Use words from real life. If they're one woman's words, get her yes.", match: /^["“]/ },
  { id: "say-this", name: "Say this instead", shape: "Instead of \"[usual line]\", try \"[kinder line]\".", example: "Instead of \"let me know if you need anything\", try \"I'm bringing dinner on Thursday\".", onScreen: "What to text her", use: "Wednesday. She can use it tonight, so she saves it.", care: "Say the words out loud first. They should sound like a person.", match: /^instead of\b/i },
  { id: "midway", name: "Start in the middle", shape: "And that's when [the moment it turned].", example: "And that's when I realised nobody had asked me either.", onScreen: "Nobody had asked me", use: "A story. She stays to find out how you got there.", care: "Fill in the gap within the first few lines.", match: /^(?:…|\.\.\.)?\s*(?:and|so) (?:that(?:'|’)s when|then)\b/i },
  { id: "old-saying", name: "An old saying, turned", shape: "[A line she's heard all her life, made true].", example: "Good girls finish tired.", onScreen: "Good girls finish tired", use: "A little sass. Women send it to each other.", care: "Aim it at the expectation, never at a woman.", match: /^(?:good|nice) girls\b/i },
  { id: "one-woman", name: "For one woman", shape: "For the woman who [exact situation].", example: "For the woman eating Christmas lunch in her car.", onScreen: "For her, today", use: "Speaking to one person. She sends it to a friend it fits.", care: "Make it a situation, not a label or an age.", match: /^(?:for|to) the woman\b/i },
  { id: "useful-list", name: "The short, useful list", shape: "[Two to five] things to say when [moment].", example: "Three things to say when she tells you he's left.", onScreen: "He's left. Say this.", use: "Carousels, and Reels worth saving.", care: "Five at most, and each one has to be good.", match: /^(?:two|three|four|five|[2-5])\b(?! in\b)/i },
  { id: "before", name: "Before you", shape: "Before you [the thing she's about to do], [one thing to know].", example: "Before you say you're fine, read this.", onScreen: "Before you say fine", use: "Reaching her right before a hard conversation or a decision.", care: "Steady her. Never frighten her into watching.", match: /^before you\b/i },
  { id: "again", name: "If I had it again", shape: "If I [were starting this again], I'd [do this first].", example: "If I were starting again at 45, I'd tell one friend first.", onScreen: "I'd tell one friend first", use: "A lesson a beginner can use the same day.", care: "One lesson, not ten. Say what you did the first time.", match: /^if i\b/i },
  { id: "sourced", name: "A number with its source", shape: "[Figure], and [what it means for her].", example: "Almost one in four Australian women have been emotionally abused by a partner they lived with.", onScreen: "Almost one in four. Source: ABS", use: "Showing her it isn't only her.", care: "Put the source on screen. No source, no number.", match: /\bone in (?:two|three|four|five|six|seven|eight|nine|ten)\b|\b\d+ in \d+\b|\d\s?%/i },
];

// Most particular first: "Nobody tells you" should never be read as a plain "you" line.
const MATCH_ORDER = ["sourced", "before", "again", "useful-list", "nobody-says", "allowed", "say-this", "one-woman", "her-words", "midway", "old-saying", "question", "go-first", "me-too"];

export function shapeOf(line: string): Shape | null {
  const t = line.trim();
  for (const id of MATCH_ORDER) {
    const s = SHAPES.find((x) => x.id === id)!;
    if (s.match.test(t)) return s;
  }
  return null;
}

/** Popular formulas that don't fit SBF, and what to do in their place. */
export const LEFT_OUT = [
  { name: "\"Comment a word and I'll send it\"", why: "Your brief rules out bait.", instead: "Ask a question worth answering, and say plainly where the link is." },
  { name: "Made-up deadlines", why: "Urgency works by making her anxious.", instead: "Let good posts last. She can find it next year." },
  { name: "\"You're doing it wrong\"", why: "She hears that enough.", instead: "Say what makes it hard, then what helps." },
  { name: "Money-loss and income boasts", why: "Attention isn't trust.", instead: "Tell her what it cost you in sleep, pride or time." },
  { name: "A computer-made you", why: "She came to meet a person. SBF only works if it's really you.", instead: "Film four Reels in one afternoon, so being real takes less of your week." },
  { name: "Fifty pages at once", why: "You can't answer fifty rooms full of women.", instead: "One page, where she gets a reply." },
  { name: "Before and after", why: "Healing isn't a makeover.", instead: "Show one honest moment in the middle." },
];

/** One idea, all the way round. The method came from a Reel about AI copies; the woman in this one is real. */
export const LOOP: { name: string; what: string; who: "You" | "Ava"; label: string; href: string }[] = [
  { name: "Be yourself", what: "Your face, your voice, your kitchen. Nobody stands in for you.", who: "You", label: "One filming day", href: "#film" },
  { name: "Know the brand", what: "Your brief, your words and what you'd never say, read before every draft.", who: "Ava", label: "Brand library", href: "/brand" },
  { name: "Listen each morning", what: "What women are talking about today, with the source beside it.", who: "Ava", label: "Daily news", href: "/news" },
  { name: "Draft, then change it", what: "Ava writes a first go. You put your own life in it.", who: "You", label: "Write and check", href: "#write" },
  { name: "Try it, then learn", what: "Show it to women who don't follow you yet. See what they send on.", who: "You", label: "Say it again", href: "#again" },
];

/* ───────────── The next seven days ───────────── */

type Lines = { mon: string; tue: string; wed: string; thu: string; fri: string; sat: string; sun: string };

/** First lines for each month's issue. Friday's are for the owner to finish: anything in [brackets] is hers to fill in. */
export const MONTH_LINES: Record<string, Lines> = {
  // Thursday 31 December is New Year's Eve, so its letter closes the year.
  "2026-12": { mon: "You laughed at the table and felt miles away.", tue: "Being alone and being lonely are two different things.", wed: "Three texts to send when you're lonely and don't want to say so.", thu: "The letter you'd write tonight to the woman who got you here.", fri: "I felt loneliest when [who was there].", sat: "Dress up for the party you're throwing at home.", sun: "Who made this year easier for you?" },
  "2027-01": { mon: "You're someone different in every room, and tired in all of them.", tue: "Too loud, too quiet, too much. Who told you that?", wed: "Three things to say when someone tells you you've changed.", thu: "The letter you'd write to the part of you that you hid to fit in.", fri: "I was told I was too [the word they used], and I'm keeping it.", sat: "Who are you getting dressed for?", sun: "Which part of you have you been keeping quiet?" },
  "2027-02": { mon: "You still know her birthday, and you still don't text.", tue: "Nobody gives you a day off work to get over a friend.", wed: "Three ways to text a friend after a long silence.", thu: "The letter you'd send her if you weren't being polite.", fri: "I miss [first name or \"a friend\"], and I've never told her.", sat: "The dress your best friend made you buy.", sun: "Which friend knew you before all of this?" },
  "2027-03": { mon: "You practise what you'll say to the doctor in the car.", tue: "You were told it was stress before anyone examined you.", wed: "Three things to write down before your appointment.", thu: "The letter you'd write to whoever said it was nothing.", fri: "I was told it was nothing when [what happened].", sat: "Wear the soft jumper. Your waiting room will be cold.", sun: "When did somebody finally believe you?" },
  "2027-04": { mon: "You know when the milk runs out, and nobody else does.", tue: "Noticing you're out of milk is part of the job.", wed: "Instead of \"can you help\", try \"this one is yours now\".", thu: "The letter you'd write to the list in your head.", fri: "I stopped remembering [one thing] and this is what happened.", sat: "Your lipstick's on and the washing basket's still full.", sun: "What do you remember for everybody else?" },
  "2027-05": { mon: "You check his mood before you say you're going out.", tue: "He chose your clothes, and called it caring.", wed: "Three things to say to a friend who might not be safe.", thu: "The letter you'd write to the friend who stayed.", fri: "I wish someone had said [what you needed to hear].", sat: "Your softest jumper and a slow morning.", sun: "Who would you ring at midnight?" },
  "2027-06": { mon: "You're the only one he tells.", tue: "Your son learns early which feelings to hide.", wed: "Three ways to ask him who else he talks to.", thu: "The letter you'd write to the man who says he's fine.", fri: "I realised I was his only friend when [the moment].", sat: "You've had his jumper since winter. Keep it.", sun: "Which man in your life listens well?" },
  "2027-07": { mon: "You sit down, then get up to fix one more thing.", tue: "You don't have to finish the list to earn a rest.", wed: "Three kind ways to say no this week.", thu: "The letter you'd write to everyone who needs something.", fri: "I don't know how to rest, so I [what you do instead].", sat: "Your pyjamas, with the good earrings.", sun: "What did you leave undone today?" },
  "2027-08": { mon: "You wrote the email asking for more, then deleted it.", tue: "Asking for your pay to be fair isn't greedy.", wed: "Three sentences for asking to be paid properly.", thu: "The letter you'd write to the job that thanked you and paid him.", fri: "I accepted [what you took] because asking felt rude.", sat: "The jacket you wear when you mean it.", sun: "What would you ask your boss for if nobody minded?" },
  "2027-09": { mon: "You typed \"I'm okay\" and put the phone face down.", tue: "If you ask whether she's okay, stay for the answer.", wed: "Instead of \"let me know if you need anything\", try \"I'm coming on Thursday\".", thu: "The letter you'd write to the person who noticed.", fri: "I wasn't okay, and what helped was [one small thing].", sat: "No mascara today. You're allowed a cry in the car.", sun: "What helped you on a day you weren't okay?" },
  "2027-10": { mon: "You're awake at 3 am and nobody warned you.", tue: "You're in a meeting, and so is menopause.", wed: "Three questions to take to your doctor about menopause.", thu: "The letter you'd write to your body.", fri: "I wish I'd been told about [what surprised you].", sat: "Your linen shirt, a fan and no apologies.", sun: "What do you wish you'd been told about your body?" },
  "2027-11": { mon: "You wrote the post, then thought about who'd see it.", tue: "You were told to log off, as if that fixed it.", wed: "Three things to do first when someone is cruel online.", thu: "The letter you'd write to the woman who went quiet.", fri: "I stopped posting [what] because [why].", sat: "Post the photo where you're laughing.", sun: "Whose voice do you miss when you open your phone?" },
  "2027-12": { mon: "You set one less place this year.", tue: "Christmas is work, and you know who's doing it.", wed: "Three things to say to someone spending Christmas alone.", thu: "The letter you'd write to the empty chair.", fri: "I miss [who] most when [the small moment].", sat: "You can wear sequins on your own sofa.", sun: "Who would you save a seat for?" },
};

/**
 * The month's own lines lead in the first week. After that each week takes a turn (listen, help, gather), so a whole month
 * can be planned without saying the same thing four times. The last few days, if there are any, look back.
 */
const LATER_WEEKS: Lines[] = [
  { mon: "Something a woman said back to you: [her words, with her yes].", tue: "What this looks like at your work, on paper.", wed: "The answers you've sent me most this month, in one place.", thu: "The letter you'd write to the woman who thought it was only her.", fri: "What you told me this month changed my mind about [one thing].", sat: "Wear the thing that feels most like you.", sun: "Something good a woman you know did: [what she did, with her yes]." },
  { mon: "You nearly asked for help, then said you were fine.", tue: "Where you can get help with this, and what it costs.", wed: "Three small things that helped other women with this.", thu: "The letter you'd write to the friend who'd want to know.", fri: "I asked for help with [what], and this is how it went.", sat: "You borrowed it from a friend and never gave it back.", sun: "What small thing helped you this week?" },
  { mon: "You read all the comments and thought, so it isn't only me.", tue: "What would make this fairer for you, in plain words.", wed: "How to bring this up with a friend, word for word.", thu: "The letter you'd send with an invitation inside it.", fri: "The room I needed was [where], so I'm making it.", sat: "Your brightest lipstick, for an ordinary errand.", sun: "Who would you bring with you?" },
  { mon: "The moment from this month you keep thinking about.", tue: "One thing about this you'd still change.", wed: "Everything from this month worth keeping, in one post.", thu: "The letter you'd write to yourself on the first of the month.", fri: "I got [one thing] wrong this month, and here's what I'd say now.", sat: "The photo from this month that made you laugh.", sun: "What are you taking with you into next month?" },
];
/** On a hard subject, nobody's story is quoted, even with permission. */
const LATER_CARE: Partial<Lines>[] = [{ mon: "What I've learned from listening this month, with nobody's details in it." }];

function linesFor(date: string, phase: Phase): Lines {
  const first = MONTH_LINES[phase.key];
  const week = date.startsWith(phase.key) ? Math.floor((Number(date.slice(8, 10)) - 1) / 7) : 0;
  // December 2026 is already drafted, so its lines stay as they are.
  if (week === 0 || phase.key < "2027") return first;
  return { ...LATER_WEEKS[week - 1], ...(phase.care ? LATER_CARE[week - 1] : {}) };
}

export type Day = {
  date: string; // yyyy-mm-dd in Brisbane
  label: string;
  name: string;
  format: string;
  line: string;
  /** What she's asked at the end. A question or a plain next step, never a keyword. */
  ending: string;
  job: string;
  phase: Phase;
  /** Sundays have a letter as well as a post. */
  note?: string;
  /** A real draft already on the calendar for this day. It takes the place of the suggestion. */
  draft?: string;
};

/** Put the posts already on the calendar into the week, so she sees her own words and not a suggestion. */
export function withDrafts(week: Day[], drafts: { id: string; date: string; hook: string; format: string; ending: string; concept?: string | null }[]): Day[] {
  return week.map((d) => {
    const p = drafts.find((x) => x.date === d.date);
    // A drafted post keeps its own name, even when it goes out on another day.
    const r = RHYTHM.find((x) => p?.concept?.startsWith(x.name));
    return p ? { ...d, name: r?.name ?? d.name, draft: p.id, line: p.hook, format: p.format, ending: p.ending } : d;
  });
}

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Which week of ask, listen, help, gather a date falls in. Before the plan starts, it's always "ask". */
export function loopStep(date: string, phase: Phase) {
  if (!date.startsWith(phase.key)) return MONTH_LOOP[0];
  return MONTH_LOOP[Math.min(3, Math.floor((Number(date.slice(8, 10)) - 1) / 7))];
}

/** The next seven days (or as many as asked for), starting today in Brisbane, from the strategy's weekly rhythm and the month's issue. */
export function weekPlan(now: Date, days = 7): Day[] {
  return Array.from({ length: days }, (_, i) => {
    const at = new Date(now.getTime() + i * 86400_000);
    const local = new Date(at.getTime() + 10 * 3600_000);
    const date = local.toISOString().slice(0, 10);
    const label = NAMES[local.getUTCDay()];
    const short = label.slice(0, 3);
    const phase = currentPhase(at);
    const base = { date, label, phase };
    const r = RHYTHM.find((x) => x.day === short)!;
    const key = short.toLowerCase() as keyof Lines;
    const ending = { mon: "Is it only me?", tue: "Have you seen this too?", wed: "Which one would you use first?", thu: "Who would you send it to?", fri: phase.question, sat: "What would you wear?", sun: "One line is plenty." }[key];
    return { ...base, name: r.name, format: r.format, line: linesFor(date, phase)[key], ending, job: r.job, ...(short === "Sun" ? { note: `The Sunday note: one letter about "${phase.title.toLowerCase()}".` } : {}) };
  });
}

/** A plain outline to write over, so nobody starts from an empty box. */
export function starter(line: string, ending: string, format: string): string {
  return format === "Carousel"
    ? [line, "[Why this is hard, in one kind sentence.]", "[The first thing she can use, word for word.]", "[The second.]", "[The third.]", ending].join("\n")
    : [line, "[Where you were, and one small detail.]", "[What you thought it meant about you.]", "[What you know now, said plainly.]", ending].join("\n");
}

/* ───────────── Checks ───────────── */

export type Note = { ok: boolean; text: string };

/** A warm speaking pace. Most people read a script aloud faster than they should. */
export const WORDS_PER_MINUTE = 150;
export const LONG_BEAT = 6;
/** Instagram cuts a caption at roughly this many characters. */
export const CAPTION_CUT = 125;
export const CAPTION_LIMIT = 2200;

export const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const seconds = (t: string) => Math.round((words(t) / WORDS_PER_MINUTE) * 600) / 10;

const SLOW_START = /^(?:hey|hi|hello|good morning|welcome back|so,? today|today (?:i|we)\b|in this (?:video|reel|post)|i (?:just )?wanted to|let(?:'|’)s talk about|stop scrolling|wait for it)/i;
const PRESSURE = /\b(?:[Cc]omment|[Tt]ype|[Dd][Mm] me)\s+(?:the word\s+)?["“'‘]?[A-Z]{3,}\b|\b(?:last chance|before it(?:'|’)s too late|hurry|don(?:'|’)t miss out|only \d+ (?:left|spots)|link disappears|secret (?:they|nobody|no one))\b/;
const PRESSURE_ANY_CASE = /\b(?:last chance|before it(?:'|’)s too late|hurry|don(?:'|’)t miss out|only \d+ (?:left|spots))\b/i;
const SHAME = /\byou(?:'|’)?(?:re| are) (?:doing (?:it|this|\w+) (?:all )?wrong|the problem|too (?:much|sensitive|old|lazy))\b|\bno excuses\b|\bstop being\b|\blet yourself go\b/i;
const CONCRETE = /\d|["“]|\b(?:one|two|three|four|five|ten|minutes?|hours?|days?|years?|night|morning|monday|tuesday|wednesday|thursday|friday|saturday|sunday|christmas|birthday|car|kitchen|table|bed|bathroom|phone|email|text|letter|doctor|school|work|milk|dinner|lunch|room|chair|marriage|friend|mum|mother|daughter)\b/i;
const TO_HER = /\b(?:you|your|you(?:'|’)re|i|my|me|she|her|we|us|woman|women)\b/i;
const STOCK = /\b(?:in today(?:'|’)s (?:world|society)|at the end of the day|here(?:'|’)s the thing|let that sink in|it(?:'|’)s not just .{2,40}, it(?:'|’)s|dive (?:in|into)|navigat(?:e|ing) (?:the|life)|embrace your|live your best life|you(?:'|’)ve got this|tapestry|testament to)\b/i;
const HARD = /\b(?:suicid\w*|self[- ]harm|kill(?:ed)? (?:myself|herself)|domestic violence|family violence|coercive control|abus(?:e|ed|er|ive)|rape[d]?|assault(?:ed)?|not (?:be )?safe)\b/i;

const brandNotes = (text: string): Note[] =>
  // Headline full stops and figures in brackets are handled by the approval check later; here only what she'd hear.
  checkBrandCopy({ caption: text }).map((i) => ({ ok: false, text: i.detail.replace(" in caption", "") }));

const kindness = (t: string): Note[] => {
  if (PRESSURE.test(t) || PRESSURE_ANY_CASE.test(t)) return [{ ok: false, text: "It pushes her. Swap the pressure or the keyword for a real question." }];
  if (SHAME.test(t)) return [{ ok: false, text: "She could hear this as blame. Aim it at the expectation, not at her." }];
  return [{ ok: true, text: "No pressure and no blame." }];
};

export type LineCheck = { line: string; seconds: number; shape: Shape | null; notes: Note[]; passed: number };

/** Plain checks on a first line. These are rules of thumb, not a prediction of views. */
export function checkLine(line: string): LineCheck {
  const t = line.trim();
  const n = words(t);
  const notes: Note[] = [
    ...kindness(t),
    SLOW_START.test(t) ? { ok: false, text: "It warms up first. Start at the sentence after this one." } : { ok: true, text: "It starts straight away." },
    n > 16 ? { ok: false, text: `${n} words is a lot to take in. Try for 16 or fewer.` } : { ok: true, text: "Short enough to say in one breath." },
    CONCRETE.test(t) ? { ok: true, text: "There's something real to picture." } : { ok: false, text: "Nothing to picture yet. Add a place, a time or an object." },
    TO_HER.test(t) ? { ok: true, text: "It sounds like one person talking to another." } : { ok: false, text: "It could be about anyone. Bring in you, her or I." },
    ...(STOCK.test(t) ? [{ ok: false, text: "That phrase is everywhere. Say it how you'd say it to a friend." }] : []),
    ...brandNotes(t),
  ];
  return { line: t, seconds: seconds(t), shape: shapeOf(t), notes, passed: notes.filter((x) => x.ok).length };
}

/** Best first. A line that pushes or blames always goes last, however well it's written. */
export function rankLines(text: string): LineCheck[] {
  const lines = [...new Set(text.split("\n").map((l) => l.trim()).filter(Boolean))].slice(0, 12);
  const weight = (c: LineCheck) => (c.notes[0].ok ? 100 : 0) - c.notes.filter((n) => !n.ok).length;
  return lines.map(checkLine).sort((a, b) => weight(b) - weight(a));
}

export type Beat = { text: string; start: number; seconds: number; long: boolean };
export type ScriptCheck = { beats: Beat[]; total: number; words: number; gaps: number; notes: Note[] };

/** Splits a script into spoken beats and times them. Anything in [brackets] still needs writing. */
export function checkScript(text: string, target: number): ScriptCheck {
  const lines = text.split(/\n+|(?<=[.?…]["”]?)\s+(?=[A-Z"“[])/).map((l) => l.trim()).filter(Boolean);
  let start = 0;
  const beats = lines.map((l) => {
    const s = seconds(l);
    const b = { text: l, start: Math.round(start * 10) / 10, seconds: s, long: s > LONG_BEAT };
    start += s;
    return b;
  });
  const total = Math.round(start * 10) / 10;
  const gaps = (text.match(/\[[^\]]+\]/g) ?? []).length;
  if (!beats.length) return { beats, total: 0, words: 0, gaps: 0, notes: [] };
  const over = total - target;
  const long = beats.filter((b) => b.long).length;
  const spare = Math.round((Math.abs(over) / 60) * WORDS_PER_MINUTE);
  const last = beats[beats.length - 1].text;
  const notes: Note[] = [
    ...kindness(text),
    over > 3 ? { ok: false, text: `About ${Math.round(over)} seconds over. Cut around ${spare} words.` } : { ok: true, text: over < -8 ? `It runs short, with room for ${spare} more words. Short is fine.` : "It fits the length you chose." },
    long ? { ok: false, text: `${long} ${long === 1 ? "line runs" : "lines run"} past ${LONG_BEAT} seconds. Split ${long === 1 ? "it" : "them"}, or change what's on screen.` } : { ok: true, text: "No line runs too long." },
    /\?["”]?$/.test(last) ? { ok: true, text: "It ends with a question she can answer." } : { ok: false, text: "End with one question she could answer in a line." },
    ...(gaps ? [{ ok: false, text: `${gaps} ${gaps === 1 ? "gap" : "gaps"} in [brackets] still to fill with your own words.` }] : []),
    ...(HARD.test(text) ? [{ ok: false, text: "This is a hard subject. Put support details on the post: 1800RESPECT is 1800 737 732, Lifeline is 13 11 14, and 000 is for emergencies." }] : []),
    ...(STOCK.test(text) ? [{ ok: false, text: "One phrase in here is everywhere. Say it how you'd say it to a friend." }] : []),
    ...brandNotes(text),
  ];
  return { beats, total, words: words(text), gaps, notes };
}

export type CaptionCheck = { shown: string; hidden: boolean; length: number; notes: Note[] };

export function checkCaption(text: string): CaptionCheck {
  const t = text.trim();
  const first = t.split("\n")[0];
  const cut = first.length > CAPTION_CUT;
  const shown = cut ? first.slice(0, CAPTION_CUT).replace(/\s+\S*$/, "") : first;
  const tags = (t.match(/#\w+/g) ?? []).length;
  const questions = (t.match(/\?/g) ?? []).length;
  if (!t) return { shown: "", hidden: false, length: 0, notes: [] };
  return {
    shown,
    hidden: shown.length < t.length,
    length: t.length,
    notes: [
      ...kindness(t),
      cut ? { ok: false, text: `The first line is ${first.length} characters, so it's cut off mid-thought. Aim for ${CAPTION_CUT}.` } : { ok: true, text: "The first line shows in full." },
      t.length > CAPTION_LIMIT ? { ok: false, text: `${t.length - CAPTION_LIMIT} characters over Instagram's limit.` } : { ok: true, text: "It's inside Instagram's limit." },
      questions === 0 ? { ok: false, text: "Ask her one thing before you finish." } : questions > 2 ? { ok: false, text: `${questions} questions is a quiz. Keep the best one.` } : { ok: true, text: "It asks her one clear thing." },
      ...(tags > 5 ? [{ ok: false, text: `${tags} hashtags. Three to five that describe the post is plenty.` }] : []),
      ...(HARD.test(t) && !/1800 ?737 ?732|13 ?11 ?14/.test(t) ? [{ ok: false, text: "This is a hard subject. Add support details: 1800RESPECT is 1800 737 732, Lifeline is 13 11 14, and 000 is for emergencies." }] : []),
      ...brandNotes(t),
    ],
  };
}

/* ───────────── One longer piece, used again ───────────── */

export type Piece = { line: string; day: string; name: string; format: string; shape: Shape | null };

/** Which weekly post each kind of line suits. Anything else is a "Me too". */
const SUITS: Record<string, string> = { "go-first": "Fri", midway: "Fri", "say-this": "Wed", "useful-list": "Wed", sourced: "Wed", "one-woman": "Thu", "her-words": "Thu" };

/** The strongest lines already in a note, a podcast transcript or an article, and the day each one suits. */
export function reuse(text: string, limit = 5): Piece[] {
  const lines = text.split(/\n+|(?<=[.?…]["”]?)\s+(?=[A-Z"“])/).map((l) => l.trim()).filter((l) => words(l) >= 4 && words(l) <= 18);
  return [...new Set(lines)]
    .map((line, i) => ({ c: checkLine(line), i }))
    .filter(({ c }) => c.notes[0].ok && c.notes[1].ok)
    .map((x) => ({ ...x, weight: (x.c.shape ? 2 : 0) - x.c.notes.filter((n) => !n.ok).length }))
    .sort((a, b) => b.weight - a.weight || a.i - b.i)
    .slice(0, limit)
    .map(({ c }) => {
      const r = RHYTHM.find((x) => x.day === (SUITS[c.shape?.id ?? ""] ?? "Mon"))!;
      return { line: c.line, day: r.day, name: r.name, format: r.format, shape: c.shape };
    });
}

/* ───────────── Stories ───────────── */

/** One gentle run of Stories for a day. She answers if she wants to, and never has to say a keyword. */
export const storyRun = (question: string) => [
  { name: "Show where you are", what: "Your desk, the car, the dishes. No introduction needed.", sticker: "None" },
  { name: "Say the true thing", what: "One sentence about this month's issue, from your own week.", sticker: "Captions, so she can watch on mute" },
  { name: "Let her nod", what: "\"Is it only me?\" with two honest answers. One tap is enough for a woman who isn't ready to write.", sticker: "Poll" },
  { name: "Ask properly", what: question, sticker: "Question box" },
  { name: "Give it back", what: "Share a few answers with the names covered, and only if you said you might when you asked.", sticker: "Link to the Sunday note" },
];

/* ───────────── What's working ───────────── */

export type Standout<T> = T & { times: number; shape: Shape | null };
export const MIN_POSTS = 5;

/**
 * Posts that were sent and saved far more than your own usual, for every person reached.
 * Compared with your middle post, so one runaway result can't hide the rest. Null until there are enough to compare.
 */
export function standouts<T extends { hook: string; reach: number; shares: number; saves: number }>(perf: T[], limit = 3): Standout<T>[] | null {
  const real = perf.filter((p) => p.reach > 0);
  if (real.length < MIN_POSTS) return null;
  const rate = (p: T) => (p.shares + p.saves) / p.reach;
  const sorted = real.map(rate).sort((a, b) => a - b);
  const mid = sorted.length / 2;
  const median = sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
  if (median <= 0) return [];
  return real
    .map((p) => ({ ...p, times: Math.round((rate(p) / median) * 10) / 10, shape: shapeOf(p.hook) }))
    .filter((p) => p.times >= 1.5)
    .sort((a, b) => b.times - a.times)
    .slice(0, limit);
}

export type SundayPost<T> = T & { kept: number; best: boolean };
export type Sunday<T> = { posts: SundayPost<T>[]; best: SundayPost<T>; quiet: SundayPost<T> | null };
export const SUNDAY_MIN = 4;

/** The last seven posts, oldest first, by shares and saves for every 1,000 people reached. The strongest three are marked. */
export function lastSeven<T extends { publishedAt: Date | null; reach: number; shares: number; saves: number }>(perf: T[]): Sunday<T> | null {
  const real = perf.filter((p) => p.reach > 0 && p.publishedAt).sort((a, b) => a.publishedAt!.getTime() - b.publishedAt!.getTime()).slice(-7);
  if (real.length < SUNDAY_MIN) return null;
  const rows = real.map((p) => ({ ...p, kept: Math.round(((p.shares + p.saves) / p.reach) * 10_000) / 10, best: false }));
  const order = [...rows].sort((a, b) => b.kept - a.kept);
  // Never mark everything: at most three, and fewer than half when there are only a few.
  for (const p of order.slice(0, Math.min(3, Math.floor(rows.length / 2)))) if (p.kept > 0) p.best = true;
  const quiet = order.at(-1)!;
  return { posts: rows, best: order[0], quiet: quiet.kept < order[0].kept ? quiet : null };
}

export type TopicResult = { topic: string; posts: number; reach: number; sent: number };

/** Shares and saves for every 1,000 people reached, by topic, strongest first. Needs two topics with at least two posts each. */
export function byTopic<T extends { category: string; reach: number; shares: number; saves: number }>(perf: T[]): TopicResult[] | null {
  const g = new Map<string, { posts: number; reach: number; kept: number }>();
  for (const p of perf) {
    if (p.reach <= 0) continue;
    const t = g.get(p.category) ?? { posts: 0, reach: 0, kept: 0 };
    g.set(p.category, { posts: t.posts + 1, reach: t.reach + p.reach, kept: t.kept + p.shares + p.saves });
  }
  const rows = [...g].filter(([, t]) => t.posts >= 2);
  if (rows.length < 2) return null;
  return rows.map(([topic, t]) => ({ topic, posts: t.posts, reach: t.reach, sent: Math.round((t.kept / t.reach) * 10_000) / 10 })).sort((a, b) => b.sent - a.sent);
}
