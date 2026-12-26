/**
 * The six-month SBF strategy (January to June 2027): the words, the monthly steps and the money maths.
 * No database or server imports here, so the page's calculator can use it in the browser too.
 * Built from the owner's brand brief, their content direction and the Instagram posts they saved (26 Dec 2026).
 */

export type Task = { id: string; text: string; href?: string; link?: string };
export type Phase = {
  key: string; // yyyy-mm
  month: string;
  title: string;
  aim: string;
  /** Moments in the calendar worth planning for, with how SBF should show up. */
  dates: string[];
  tasks: Task[];
  /** Confirmed Sunday note readers to aim for by the end of the month. A target, not a forecast. */
  readers: number;
};

export const PHASES: Phase[] = [
  {
    key: "2027-01",
    month: "January",
    title: "Open the door",
    aim: "One clear promise, one easy way in, and a date for the first circle.",
    dates: ["New Year: ask what she wants to put down, not what she wants to fix."],
    readers: 50,
    tasks: [
      { id: "jan-connect", text: "Connect Instagram and check the Sunday note sign-up works from your bio link.", href: "/integrations", link: "Integrations" },
      { id: "jan-story", text: "Film your founder story: \"I left the room first. Now I'm holding the door.\" Pin it.", href: "/create", link: "Design studio" },
      { id: "jan-pins", text: "Pin two more posts: what a circle is, and what the Sunday note is." },
      { id: "jan-ask", text: "Run a six-frame Story asking what women are carrying into 2027. Turn the answers into January's posts." },
      { id: "jan-bank", text: "Plan and draft the first four weeks of posts, four a week.", href: "/bank", link: "Content bank" },
      { id: "jan-care", text: "Write the circle care plan: group agreements, what you do if someone is unsafe, and who you refer to." },
      { id: "jan-setup", text: "Sort the ABN, insurance and a venue. Set the date for February's first circle.", href: "/website/events", link: "Events" },
    ],
  },
  {
    key: "2027-02",
    month: "February",
    title: "Save her a seat",
    aim: "The first two circles, small on purpose. Learn what makes a woman come back.",
    dates: ["14 February: friendship first. Post for the woman whose great love story is her best friend."],
    readers: 120,
    tasks: [
      { id: "feb-circles", text: "Run one circle in person and one online. Hold one free seat at each.", href: "/website/events", link: "Events" },
      { id: "feb-question", text: "Ask every woman as she leaves: do you feel less alone than when you arrived? Write down what she says." },
      { id: "feb-after", text: "Within two days of each circle, write to every woman who came. Mention one thing she said." },
      { id: "feb-ritual", text: "Start one small ritual at the circle, then let the women change it until it's theirs." },
      { id: "feb-series", text: "Start the weekly series: \"The letter you'd write if you weren't being polite.\"", href: "/planner", link: "Planner" },
      { id: "feb-coaching", text: "Open a few 1:1 coaching spots with the price on the page." },
      { id: "feb-consent", text: "Get written consent before sharing any woman's words, even without her name." },
    ],
  },
  {
    key: "2027-03",
    month: "March",
    title: "Say it out loud",
    aim: "Let more women hear the voice. Double the circles only if the first ones filled.",
    dates: ["8 March, International Women's Day: one honest post, not a week of slogans.", "Endometriosis Awareness Month: believe her the first time."],
    readers: 220,
    tasks: [
      { id: "mar-circles", text: "Run two circles in person and one or two online.", href: "/website/events", link: "Events" },
      { id: "mar-podcast", text: "Record three podcast episodes in one sitting, then cut each into two Reels." },
      { id: "mar-collab", text: "Make two shared posts with women whose audience overlaps yours. Lend them your room, not just your feed." },
      { id: "mar-review", text: "Look at which posts were sent to a friend most. Make three more on those subjects.", href: "/analytics", link: "Analytics" },
    ],
  },
  {
    key: "2027-04",
    month: "April",
    title: "Give her a reason to stay",
    aim: "Turn one good night into a regular place to belong.",
    dates: ["School holidays and Easter: the mental load, said plainly and with some humour."],
    readers: 350,
    tasks: [
      { id: "apr-members", text: "Offer a small founding membership, first to women who have already come twice." },
      { id: "apr-host", text: "Choose one woman from the circles to train as a co-host, so this doesn't rest on you alone." },
      { id: "apr-refresh", text: "Refresh and repost your three most useful January posts. Useful things don't expire.", href: "/library", link: "Library" },
      { id: "apr-money", text: "Put your real numbers into the plan below. Keep, change or drop each offer." },
    ],
  },
  {
    key: "2027-05",
    month: "May",
    title: "Stand beside her",
    aim: "Show up for the hardest subjects with care, and with nothing for sale beside them.",
    dates: ["Domestic and Family Violence Prevention Month (Queensland): support details on every post.", "9 May, Mother's Day: include the woman who dreads it."],
    readers: 500,
    tasks: [
      { id: "may-dv", text: "Plan a small set of posts with a specialist service. End each one with 1800RESPECT and Lifeline.", href: "/create", link: "Design studio" },
      { id: "may-friend", text: "Run a bring-a-friend circle: every woman can bring someone who needs it." },
      { id: "may-retreat", text: "Open a waitlist for one day retreat. Book the venue only when enough women have said yes." },
      { id: "may-partner", text: "Approach one local partner you'd recommend to a friend for free." },
    ],
  },
  {
    key: "2027-06",
    month: "June",
    title: "Pull out the good chairs",
    aim: "The first day retreat, and an honest look at what this has become.",
    dates: ["14 to 20 June, Men's Health Week: men's loneliness, with compassion.", "30 June, end of financial year: money confidence without the jargon."],
    readers: 750,
    tasks: [
      { id: "jun-retreat", text: "Run the day retreat if the waitlist filled. If it didn't, run another circle instead.", href: "/website/events", link: "Events" },
      { id: "jun-letter", text: "Write the community a letter: what we made, what it cost, what's next.", href: "/website/newsletter", link: "Sunday note" },
      { id: "jun-review", text: "Review all six months: who came back, what paid, what wore you out." },
      { id: "jun-next", text: "Set July to December. Keep only what made women feel less alone or paid its way." },
    ],
  },
];

export const TASK_IDS = new Set(PHASES.flatMap((p) => p.tasks.map((t) => t.id)));

/** The phase for a date in Brisbane: the first before the plan starts, the last once it has ended. */
export function currentPhase(now: Date): Phase {
  const key = new Date(now.getTime() + 10 * 3600_000).toISOString().slice(0, 7);
  return PHASES.find((p) => p.key >= key) ?? PHASES[PHASES.length - 1];
}

/** Five small habits of kindness, ticked off each week. They start fresh every Monday. */
export const KINDNESS: { id: string; name: string; what: string; href?: string; link?: string }[] = [
  { id: "answer", name: "Answer her, not the comment", what: "Say back one thing she told you before you say anything of your own.", href: "/inbox", link: "Community inbox" },
  { id: "remember", name: "Remember one thing", what: "Go back to one woman and ask how it went: the interview, the move, the first night alone." },
  { id: "quiet", name: "Notice the quiet one", what: "Welcome someone new, or someone who reads everything and never says a word." },
  { id: "unposted", name: "Do one kind thing you'll never post", what: "No photo, no story, no caption. If it needs an audience, it's marketing." },
  { id: "thank", name: "Thank someone by name", what: "The venue, a co-host, the friend who packed up the chairs. Say exactly what they did." },
];

const KIND_IDS = new Set(KINDNESS.map((k) => k.id));

/** The Monday that starts this week in Brisbane, as yyyy-mm-dd. */
export function weekKey(now: Date): string {
  const d = new Date(now.getTime() + 10 * 3600_000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export type KindWeek = { week: string; done: string[] };

/** This week's ticks. Last week's are dropped, so there is no streak to keep up and nothing to fall behind on. */
export function kindThisWeek(saved: KindWeek | undefined, now: Date): KindWeek {
  const week = weekKey(now);
  return { week, done: saved?.week === week ? saved.done.filter((id) => KIND_IDS.has(id)) : [] };
}

export const isKindness = (id: string) => KIND_IDS.has(id);

export const KIND_LIMITS = [
  "Kind doesn't mean always available. Choose your reply hours and say what they are.",
  "You're a friend in the room, not her counsellor. If she isn't safe, help her reach someone trained.",
  "What she tells you stays with you. Never a post, never a \"someone told me\", unless she says yes.",
  "Never promise something you can't keep doing when there are 500 of them.",
];

/** What the artist the owner admires does, and what SBF takes from it. Never named in SBF's own words: the brand brief rules out celebrities. */
export const ADMIRED: { verdict: "Her marketing" | "Her heart" | "Not for you"; does: string; sbf: string }[] = [
  { verdict: "Her marketing", does: "Her work comes in chapters, each with its own mood.", sbf: "Your six months are chapters too. Open and close each one with a letter." },
  { verdict: "Her marketing", does: "She leaves small details for people who pay attention.", sbf: "Keep a few things only regulars know: the good chairs, how you sign off, the question you always ask last." },
  { verdict: "Her marketing", does: "The people who love her made their own traditions.", sbf: "Start one small circle ritual, then let the women change it until it's theirs." },
  { verdict: "Her heart", does: "She chose gifts for particular people, with notes written to them.", sbf: "You don't need the gift. The part that matters is that she'd paid attention." },
  { verdict: "Her heart", does: "She thanked her tour's truck drivers with handwritten notes, along with large bonuses.", sbf: "Look after the people nobody sees. How you treat them is the brand." },
  { verdict: "Her heart", does: "She writes the embarrassing, specific truth, so people hear their own life in it.", sbf: "That's your Friday post. Say the part you'd usually leave out." },
  { verdict: "Not for you", does: "Many limited editions, some sold against a countdown.", sbf: "Some of her own fans said they felt pressured. Trust takes years to build and one bad sale to dent." },
  { verdict: "Not for you", does: "Being loved by millions she'll never meet.", sbf: "You can do what she can't: know every woman in the room by name. Small is your advantage." },
];

export const RHYTHM: { day: string; name: string; what: string; format: string; job: string }[] = [
  { day: "Mon", name: "Me too", what: "A tiny, specific moment she thought was only hers.", format: "Reel", job: "She feels seen" },
  { day: "Wed", name: "Use this tonight", what: "The words, the checklist, the thing to say.", format: "Carousel", job: "She saves it" },
  { day: "Thu", name: "The letter", what: "\"The letter you'd write if you weren't being polite.\"", format: "Carousel", job: "She sends it to a friend" },
  { day: "Fri", name: "I'll go first", what: "You, to camera, telling the truth about something it cost you.", format: "Reel", job: "She trusts you" },
  { day: "Sun", name: "The Sunday note", what: "One letter, one question, one invitation.", format: "Email", job: "She comes closer" },
];

/** What the owner's saved posts taught, and how each idea fits (or doesn't) with the brand brief. */
export const SAVED_LESSONS: { verdict: "Keep" | "Change" | "Leave"; idea: string; why: string }[] = [
  { verdict: "Keep", idea: "Be a person, not a marketing page", why: "The strongest idea in the set, and already your voice. You go first, on camera, every Friday." },
  { verdict: "Keep", idea: "Shares over likes", why: "A woman sending your post to a friend is connection you can count. It's the main post measure here." },
  { verdict: "Keep", idea: "Posts that last", why: "Use the words women search, such as \"starting over at 45\". The content bank is built for this." },
  { verdict: "Keep", idea: "Seen, taught, trusted, repeat", why: "Your week follows this cycle: Monday, Wednesday, then Thursday and Friday." },
  { verdict: "Keep", idea: "A named weekly series and three pinned posts", why: "A stranger should know who you are and what happens next within ten seconds." },
  { verdict: "Change", idea: "The mix of Reels and carousels", why: "The guides disagree: one says 70% carousels, another 40% Reels. Start at half and half, then follow your own results." },
  { verdict: "Change", idea: "Eight to twelve posts a week", why: "Four good ones you can keep up beats twelve you can't. You need energy left for the circles." },
  { verdict: "Change", idea: "Comment a keyword and get a message", why: "Your brief rules out bait. Say plainly where the link is, and answer real messages yourself." },
  { verdict: "Leave", idea: "Launch deadlines and pressure to buy", why: "Urgency works by making people anxious. That's the opposite of what you're here for." },
  { verdict: "Leave", idea: "Before-and-after stories", why: "Healing isn't a makeover. Share a woman's words, with consent, and leave out the transformation." },
];

export const MONEY_RULES = [
  "Comfort is free. The posts, the podcast and the Sunday note never go behind a payment.",
  "One free seat at every circle, offered quietly, no explanation needed.",
  "Nothing is sold on or beside a post about violence, grief, trauma or suicide. Support details only.",
  "The price is on the page. No countdowns, no \"message me for the price\".",
  "Circles and coaching are not therapy. Say so, and know who to refer to.",
];

export const DECISIONS = [
  { q: "What will each offer cost?", note: "The prices below are examples for you to replace." },
  { q: "Do you want a membership at all?", note: "It isn't in your brand brief yet. The plan can work with circles and coaching alone." },
  { q: "How many hours a week can you give this?", note: "The plan assumes four posts, one note and up to four circles a month at its busiest." },
  { q: "Which parts of your story stay private?", note: "Decide before you film. You can always tell more later, never less." },
];

/** Added to Ava's extra instructions when the owner chooses to. Marked so it is replaced, never doubled. */
export const AVA_MARK_START = "[Strategy, January to June 2027]";
export const AVA_MARK_END = "[End of strategy]";
export const AVA_STRATEGY = `${AVA_MARK_START}
Purpose: help women feel less alone. Before anything else, a post must make one woman feel seen, or give her something she can use tonight.
Weekly rhythm: Monday "Me too" (Reel, one specific relatable moment). Wednesday "Use this tonight" (carousel: script, checklist or how-to). Thursday "The letter you'd write if you weren't being polite" (carousel). Friday "I'll go first" (Reel, founder to camera). Sunday, the Sunday note.
Write to be sent to a friend and saved, not liked. Use words women really search for. Keep posts evergreen unless they answer the news.
Kindness: listen before you advise. In replies, say back one thing she told you before anything else, and don't fix, sell or tell her how to feel. Write as someone who remembers her, never as someone managing an audience.
One next step at most, usually the Sunday note or the next circle. Never use keyword-comment bait, countdowns or pressure.
Never sell on or beside posts about violence, grief, trauma or suicide: support details only. Never promise healing or describe circles or coaching as therapy. Leave founder details as placeholders for the owner to fill in.
${AVA_MARK_END}`;

export function withAvaStrategy(existing: string): string {
  const s = existing.indexOf(AVA_MARK_START);
  const e = existing.indexOf(AVA_MARK_END);
  const own = (s >= 0 && e > s ? existing.slice(0, s) + existing.slice(e + AVA_MARK_END.length) : existing).trim();
  return own ? `${own}\n\n${AVA_STRATEGY}` : AVA_STRATEGY;
}

/* ───────────── The money plan ───────────── */

export const OFFERS = [
  { key: "circle", label: "Circle seat, in person", unit: "seats" },
  { key: "online", label: "Circle seat, online", unit: "seats" },
  { key: "coaching", label: "1:1 coaching session", unit: "sessions" },
  { key: "member", label: "Membership, a month", unit: "members" },
  { key: "retreat", label: "Day retreat seat", unit: "seats" },
] as const;
export type OfferKey = (typeof OFFERS)[number]["key"];

export type MoneyPlan = {
  price: Record<OfferKey, number>;
  /** What each one costs to deliver: venue share, food, payment fees. */
  cost: Record<OfferKey, number>;
  /** How many paid for in each of the six months. */
  volume: Record<OfferKey, number[]>;
  running: number;
  ownPay: number;
  setup: number;
};

/** Example figures only. The circle price sits inside the $20 to $55 seen on Brisbane listings; the rest are placeholders. */
export const DEFAULT_MONEY: MoneyPlan = {
  price: { circle: 35, online: 20, coaching: 120, member: 25, retreat: 180 },
  cost: { circle: 10, online: 1, coaching: 4, member: 1, retreat: 95 },
  volume: {
    circle: [0, 10, 20, 20, 22, 24],
    online: [0, 8, 12, 16, 20, 24],
    coaching: [0, 2, 4, 6, 8, 8],
    member: [0, 0, 0, 5, 10, 15],
    retreat: [0, 0, 0, 0, 0, 12],
  },
  running: 300,
  ownPay: 1500,
  setup: 1000,
};

const num = (v: unknown, max: number, whole = false) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  const c = Math.min(max, Math.max(0, n));
  return whole ? Math.round(c) : Math.round(c * 100) / 100;
};

/** Whatever was saved or sent, returned as a complete plan with sensible, non-negative numbers. */
export function cleanMoney(input: unknown): MoneyPlan {
  const x = (input && typeof input === "object" ? input : {}) as Partial<Record<keyof MoneyPlan, unknown>>;
  const rec = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
  const [price, cost, volume] = [rec(x.price), rec(x.cost), rec(x.volume)];
  const out = structuredClone(DEFAULT_MONEY);
  for (const { key } of OFFERS) {
    if (price[key] !== undefined) out.price[key] = num(price[key], 100_000);
    if (cost[key] !== undefined) out.cost[key] = num(cost[key], 100_000);
    const row = volume[key];
    if (Array.isArray(row)) out.volume[key] = PHASES.map((_, i) => num(row[i], 100_000, true));
  }
  if (x.running !== undefined) out.running = num(x.running, 1_000_000);
  if (x.ownPay !== undefined) out.ownPay = num(x.ownPay, 1_000_000);
  if (x.setup !== undefined) out.setup = num(x.setup, 1_000_000);
  return out;
}

export type MonthResult = { month: string; income: number; costs: number; ownPay: number; result: number; total: number };

/** Month by month: income, costs, your pay, what's left, and the running total including set-up. */
export function moneyResults(p: MoneyPlan): MonthResult[] {
  let total = -p.setup;
  return PHASES.map((ph, i) => {
    const income = OFFERS.reduce((a, o) => a + p.price[o.key] * p.volume[o.key][i], 0);
    const costs = p.running + OFFERS.reduce((a, o) => a + p.cost[o.key] * p.volume[o.key][i], 0);
    const result = income - costs - p.ownPay;
    total += result;
    return { month: ph.month, income, costs, ownPay: p.ownPay, result, total };
  });
}

/** The first month from which every later month also pays its way, or null. */
export function profitableFrom(rows: MonthResult[]): string | null {
  let from: string | null = null;
  for (const r of rows) from = r.result > 0 ? (from ?? r.month) : null;
  return from;
}

/** The most you'd be out of pocket at any time, set-up included, and when. Month is null if that is before January. */
export function lowestPoint(rows: MonthResult[], setup: number): { short: number; month: string | null } {
  let low = { short: setup, month: null as string | null };
  for (const r of rows) if (-r.total > low.short) low = { short: -r.total, month: r.month };
  return low;
}
