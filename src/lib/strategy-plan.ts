/**
 * The SBF strategy for January to December 2027: community first, one real issue a month.
 * Paid offers are kept in LATER and the money maths below, outside the twelve months (owner's decision, 26 Dec 2026).
 * No database or server imports here, so the page's calculator can use it in the browser too.
 */

export type Task = { id: string; text: string; href?: string; link?: string };
export type Phase = {
  key: string; // yyyy-mm
  month: string;
  title: string;
  /** The real issue this month is about, and why. */
  aim: string;
  /** The one question asked all month. */
  question: string;
  /** The owner's own subjects that belong to this month (their content direction, 21 Dec 2026). */
  themes: string[];
  /** Published Australian evidence, where a good source was found. */
  fact?: { text: string; source: string; href: string };
  /** Hard subjects: support details on every post, and private replies only. */
  care?: boolean;
  dates: string[];
  tasks: Task[];
  /** Confirmed Sunday note readers to aim for by the end of the month. A target, not a forecast. */
  readers: number;
};

const INBOX = { href: "/inbox", link: "Community inbox" };
const NOTE = { href: "/website/newsletter", link: "Sunday note" };
const DESIGN = { href: "/create", link: "Design studio" };
const EVENTS = { href: "/website/events", link: "Events" };

const ARTICLES = { href: "/website", link: "Website articles" };

/** What runs through every month of 2027, whatever the issue (owner's direction, 28 Dec 2026). */
export const YEAR_THREAD = {
  title: "More of who you already are.",
  emphasis: "who you already are",
  text: "No resolutions, because she was never a project. Every month brings her a little closer to herself: more confident, happier, stronger, and side by side with other women.",
  says: ["Come home to yourself", "You can be all of it", "Nothing to fix, more to be"],
  avoid: ["New year, new you", "Your best self", "Fix, reset or glow up"],
};

/** December 2026: the month before the twelve begin. */
export const LEAD_IN: Phase = {
  key: "2026-12",
  month: "December",
  title: "Lonely in a full room",
  aim: "Loneliness, including the kind you feel with people all around you. It's loudest at this time of year, and it's the reason this place exists.",
  question: "When did you last feel lonely with people in the room?",
  themes: ["Grieving the life you thought you'd have", "Being secure in yourself"],
  fact: { text: "About one in three Australian women were counted as lonely in a 2023 survey. A different national study puts it nearer one in six. Either way, it isn't only her.", source: "The 2023 survey", href: "https://ministers.treasury.gov.au/ministers/andrew-leigh-2022/speeches/launch-state-nation-report-social-connection-australia-2023" },
  care: true,
  dates: [
    "31 December: a New Year's Eve post for the woman seeing it in alone, or wishing she were. Leave the resolutions out.",
    "1 January: open the new theme. Nothing to fix, more to be.",
  ],
  readers: 10,
  tasks: [
    { id: "dec26-article", text: "Write the loneliness article: how you can be surrounded and still feel unseen, and one small way back to people.", ...ARTICLES },
    { id: "dec26-social", text: "Make at least one more loneliness post. Take one true line from the article.", ...DESIGN },
    { id: "dec26-nye", text: "Make the New Year's Eve post: you made it here, and you don't owe midnight a new version of yourself.", ...DESIGN },
    { id: "dec26-reply", text: "Answer every woman who replies between now and New Year.", ...INBOX },
  ],
};

export const PHASES: Phase[] = [
  {
    key: "2027-01",
    month: "January",
    title: "Come home to yourself",
    aim: "No resolutions. Women can be many things at once, but we've been put in boxes, judged for stepping outside them, and it's suffocating. This month she gets to be all of it.",
    question: "Which part of you have you been keeping quiet?",
    themes: ["Being many things at once", "The boxes we're put in, and the fear of being judged", "Being your real self, out loud", "Confidence, happiness and strength, together"],
    dates: [
      "1 January: the no-resolutions post. She's already enough, and there's more of her to come.",
      "26 January: a day of mourning for many First Nations people. Keep it quiet, or share First Nations women's own words with credit.",
    ],
    readers: 25,
    tasks: [
      { id: "jan-open", text: "Post the no-resolutions message on 1 January. It opens the theme for the whole year.", ...DESIGN },
      { id: "jan-article", text: "Write the main article: women can be many things at once. Cover the boxes, the judgement for leaving them, how it suffocates us, and what coming home to yourself looks like.", ...ARTICLES },
      { id: "jan-story", text: "Go first, to camera: a box you were put in, and the part of you that never fitted. Pin it.", href: "/reels", link: "Reels and Stories" },
      { id: "jan-ask", text: "Ask the question in a Story and a post. Answer every woman who replies.", ...INBOX },
      { id: "jan-help", text: "Make a card she can finish herself: \"I'm ___, and I'm also ___.\" Share the answers, with their yes.", ...DESIGN },
      { id: "jan-connect", text: "Connect Instagram and check the Sunday note sign-up works from your bio link.", href: "/integrations", link: "Integrations" },
      { id: "jan-care", text: "Write down what you'll do if a woman tells you she isn't safe, and who you'll point her to." },
      { id: "jan-pins", text: "Pin two more posts: who this is for, and what the Sunday note is.", href: "/profile", link: "Your profile" },
    ],
  },
  {
    key: "2027-02",
    month: "February",
    title: "The friend you miss",
    aim: "Friendships that faded, ended or never quite started. Hardly anyone sends a card for that kind of loss.",
    question: "Which friendship ended without a goodbye?",
    themes: ["Female friendship", "Asking for help"],
    dates: ["14 February: friendship first. Post for the woman whose great love story is her best friend."],
    readers: 50,
    tasks: [
      { id: "feb-ask", text: "Ask the question. Collect the words women use, not only their stories.", ...INBOX },
      { id: "feb-letter", text: "Make the letter she'd send that friend if she weren't being polite.", ...DESIGN },
      { id: "feb-help", text: "Make one useful post: what to text a friend after a long silence." },
      { id: "feb-introduce", text: "Introduce two women who said the same thing, if both say yes." },
    ],
  },
  {
    key: "2027-03",
    month: "March",
    title: "Believe her the first time",
    aim: "Women's pain and symptoms being brushed off, and what it takes to be taken seriously.",
    question: "What were you told was nothing?",
    themes: ["Neurodivergent women, noticed late", "Trusting your own body"],
    fact: { text: "Two in three women who answered a national government survey said they'd met gender bias in health care. Women chose to take part, so it isn't a count of all women.", source: "The survey summary", href: "https://www.health.gov.au/sites/default/files/2024-03/endgenderbias-survey-results-summary-report_0.pdf" },
    dates: ["8 March, International Women's Day: one honest post, not a week of slogans.", "Endometriosis Awareness Month.", "26 to 29 March: Easter."],
    readers: 80,
    tasks: [
      { id: "mar-ask", text: "Ask the question, and say you can't give medical advice.", ...INBOX },
      { id: "mar-help", text: "Make a card she can take to an appointment: what to say, what to ask for, how to ask for a second opinion.", ...DESIGN },
      { id: "mar-check", text: "Ask a GP or women's health nurse to read it before you post it." },
      { id: "mar-gather", text: "Hold your first small online circle, if you're ready. Six women is plenty.", ...EVENTS },
    ],
  },
  {
    key: "2027-04",
    month: "April",
    title: "The list in her head",
    aim: "The mental load: the remembering, planning and noticing nobody sees.",
    question: "What would fall apart if you stopped remembering it?",
    themes: ["It's okay to be selfish", "Ideals nobody could live up to"],
    dates: ["Queensland school holidays, to 11 April: the load doubles. Keep it funny as well as true."],
    readers: 110,
    tasks: [
      { id: "apr-ask", text: "Ask the question and turn the answers into one long shared list.", ...INBOX },
      { id: "apr-help", text: "Make a script for handing over a whole job, not just asking for help with it.", ...DESIGN },
      { id: "apr-back", text: "Give the list back in the Sunday note, so she sees how many wrote the same thing.", ...NOTE },
      { id: "apr-rest", text: "Take one week off posting. You carry a list too." },
    ],
  },
  {
    key: "2027-05",
    month: "May",
    title: "Stand beside her",
    aim: "Coercive control and domestic violence: what it looks like, and how to be the friend who helps.",
    question: "What do you wish someone had said to you, or done?",
    themes: ["Betrayal trauma, and finding yourself again", "Accepting what you never should have had to"],
    fact: { text: "Almost one in four Australian women (23%) have been emotionally abused by a partner they lived with, since the age of 15.", source: "Australian Bureau of Statistics, 2021–22", href: "https://www.abs.gov.au/statistics/people/crime-and-justice/partner-violence/latest-release" },
    care: true,
    dates: ["Domestic and Family Violence Prevention Month (Queensland).", "9 May, Mother's Day: include the woman who dreads it."],
    readers: 140,
    tasks: [
      { id: "may-service", text: "Ask a specialist service to check your posts before they go out." },
      { id: "may-help", text: "Make one post for friends: how to stay close to someone who might not be safe.", ...DESIGN },
      { id: "may-reply", text: "Set aside time each day for private replies. Point to support, and don't tell her what to do.", ...INBOX },
      { id: "may-self", text: "Choose who you'll talk to when it gets heavy." },
    ],
  },
  {
    key: "2027-06",
    month: "June",
    title: "The men we love",
    aim: "Men's loneliness, with compassion, and what it asks of the women who carry it with them.",
    question: "Who does he talk to, apart from you?",
    themes: ["Male loneliness", "Love without carrying everything"],
    fact: { text: "More men than women are socially isolated in Australia: about 18% compared with 12%.", source: "Australian Institute of Health and Welfare", href: "https://www.aihw.gov.au/mental-health/topic-areas/social-isolation-and-loneliness" },
    dates: ["14 to 20 June: Men's Health Week."],
    readers: 170,
    tasks: [
      { id: "jun-ask", text: "Ask the question, and invite men to answer it too.", ...INBOX },
      { id: "jun-help", text: "Make a post: how to care about him without becoming his only friend.", ...DESIGN },
      { id: "jun-gather", text: "Hold a circle, or go live for 20 minutes with a woman who'd like to talk about it.", ...EVENTS },
      { id: "jun-half", text: "Halfway: read back six months of replies. Keep what made women talk to each other, and drop what didn't." },
    ],
  },
  {
    key: "2027-07",
    month: "July",
    title: "Tired isn't a personality",
    aim: "Burnout, and how hard it is to rest when everyone needs something.",
    question: "What do you do instead of resting?",
    themes: ["Small habit changes", "Using AI to take things off your list"],
    dates: ["NAIDOC Week, early July: share First Nations women's own words and work, with credit. Check the dates and theme on the NAIDOC website."],
    readers: 200,
    tasks: [
      { id: "jul-ask", text: "Ask the question. Go first with your own answer.", ...INBOX },
      { id: "jul-help", text: "Make a post of kind, short ways to say no. Test them on yourself first.", ...DESIGN },
      { id: "jul-less", text: "Post half as much this month, on purpose, and tell them why." },
      { id: "jul-gather", text: "Hold a quiet circle: cameras off if they like, nothing to prepare.", ...EVENTS },
    ],
  },
  {
    key: "2027-08",
    month: "August",
    title: "What you're owed",
    aim: "Pay, money and security, and the shame that keeps women from talking about them.",
    question: "What did you accept because asking felt rude?",
    themes: ["Changing career", "Starting over at any age"],
    fact: { text: "At half of Australia's larger employers, men's average total pay is ahead of women's by more than 11%.", source: "Workplace Gender Equality Agency, 2026", href: "https://www.wgea.gov.au/newsroom/2026-Australia-employer-gender-pay-gaps-report" },
    dates: ["Homelessness Week, early August: older women and housing.", "Equal Pay Day: the date changes each year, so check the agency's website."],
    readers: 230,
    tasks: [
      { id: "aug-ask", text: "Ask the question. Let women answer without their names.", ...INBOX },
      { id: "aug-help", text: "Make a script for asking for more money. Information only, not financial advice.", ...DESIGN },
      { id: "aug-guest", text: "Ask a free financial counselling service to answer three questions from the community." },
      { id: "aug-back", text: "Give the answers back in the Sunday note.", ...NOTE },
    ],
  },
  {
    key: "2027-09",
    month: "September",
    title: "When she says she's fine",
    aim: "Grief, low days and the conversations people are frightened to start.",
    question: "What did someone do, when you weren't okay, that helped?",
    themes: ["Depression and hope", "Recovering from cruelty that changed you"],
    care: true,
    dates: ["9 September: R U OK? Day.", "10 September: World Suicide Prevention Day."],
    readers: 260,
    tasks: [
      { id: "sep-ask", text: "Ask what helped, not what happened. It's a safer question to answer in public.", ...INBOX },
      { id: "sep-help", text: "Turn the answers into a post: twelve things that helped, in women's own words, with their yes.", ...DESIGN },
      { id: "sep-check", text: "Write privately to the women who've gone quiet." },
      { id: "sep-gather", text: "Hold a circle with support details shared at the start.", ...EVENTS },
    ],
  },
  {
    key: "2027-10",
    month: "October",
    title: "Nobody warned me",
    aim: "Menopause and the ways a body changes, said out loud and with some humour.",
    question: "What do you wish someone had told you about your body?",
    themes: ["Loving the skin you're in", "Sexuality without shame"],
    dates: ["10 October: World Mental Health Day.", "18 October: World Menopause Day."],
    readers: 300,
    tasks: [
      { id: "oct-ask", text: "Ask the question across ages. Let the older women teach the younger ones.", ...INBOX },
      { id: "oct-help", text: "Make a post of questions to take to a doctor, checked by one.", ...DESIGN },
      { id: "oct-host", text: "Ask one woman from the community to host the conversation with you." },
      { id: "oct-gather", text: "Hold a circle together with her.", ...EVENTS },
    ],
  },
  {
    key: "2027-11",
    month: "November",
    title: "Still taking up space",
    aim: "Online hate and harassment, and how women get talked out of being visible.",
    question: "What did you stop posting, and why?",
    themes: ["Double standards about age and sex", "Being brave enough to make a hard choice"],
    fact: { text: "One in three women surveyed by eSafety had been abused online in a work context.", source: "eSafety Commissioner", href: "https://www.esafety.gov.au/newsroom/media-releases/women-spotlight-1-3-women-abused-online-work-context" },
    care: true,
    dates: ["25 November to 10 December: 16 Days of Activism against Gender-Based Violence."],
    readers: 340,
    tasks: [
      { id: "nov-ask", text: "Ask the question, and moderate closely. Remove cruelty quickly.", ...INBOX },
      { id: "nov-help", text: "Make a post on blocking, saving evidence and reporting to eSafety.", ...DESIGN },
      { id: "nov-share", text: "Give your page to three women's voices for a day, with their yes." },
      { id: "nov-rules", text: "Write your community rules with the community. Pin them." },
    ],
  },
  {
    key: "2027-12",
    month: "December",
    title: "Save her a seat",
    aim: "The empty chair, the hard family table, and the woman spending Christmas alone.",
    question: "Who's missing from your table this year?",
    themes: ["Being proud of yourself", "It's never too late, including for the trip alone"],
    dates: ["25 December: be there for an hour. Set a time, open a thread and answer everyone."],
    readers: 400,
    tasks: [
      { id: "dec-ask", text: "Ask the question early in the month, before the noise starts.", ...INBOX },
      { id: "dec-thread", text: "Host one hour on Christmas Day for women on their own, or ask a friend to hold it with you." },
      { id: "dec-letter", text: "Write the community a letter: what they told you this year, and what it changed.", ...NOTE },
      { id: "dec-next", text: "Ask them what 2028 should be about. Then look at the later list, if they're asking for more." },
    ],
  },
];

/** How every month works, whatever the subject. */
export const MONTH_LOOP = [
  { week: "Week 1", name: "Ask", what: "One honest question about the issue. You answer it first." },
  { week: "Week 2", name: "Listen", what: "Reply to everyone. Then share what you heard, in their words and only with their yes." },
  { week: "Week 3", name: "Help", what: "Make one thing she can use tonight: a script, a checklist, a number to ring." },
  { week: "Week 4", name: "Gather", what: "Bring women together. A busy comment thread counts. So does a small online circle." },
];

export const LISTEN_RULES = [
  "Ask what helped before you ask what happened. She shouldn't have to relive it to belong.",
  "If someone shares something painful in public, reply gently there and carry on in private.",
  "You can point to help. You can't be the help. 1800RESPECT is 1800 737 732, Lifeline is 13 11 14, and 000 is for emergencies.",
  "Check facts at the source, and say what you don't know.",
];

/** The honest route from community to profit, with no dates on it. */
export const PROFIT_PATH = [
  { name: "Trust first", what: "Women reply, share and read the Sunday note. Nothing is for sale, so keep your costs low." },
  { name: "One paid thing", what: "When women ask for more, charge for one small thing. A circle seat is the simplest start." },
  { name: "Cover your costs, then pay yourself", what: "Add the next thing only when the first one fills more than once." },
];

/** What is working on social media going into 2027, and where it sits in this plan. Forecasts, not promises. */
export const TRENDS = [
  "Short video: two Reels a week, in your own voice.",
  "Search: put the words she'd type in the first line and on the screen, such as \"lonely in my marriage\".",
  "Saves and shares: three carousels a week worth keeping or sending on.",
  "Real belonging, burnout, money and menopause: each has its own month.",
  "Instagram first, because that's where more of your women are.",
];

/**
 * Collective Hub's marketing predictions for 2027, shared by the owner on 29 December 2026 and checked against SBF's
 * strategy, values and what evidence could be found. Their predictions are opinion; "proof" says how far the evidence goes.
 */
export const PREDICTIONS: { name: string; fit: "Already you" | "Do more" | "Later" | "Not for us"; ours: string; proof?: { label: string; href: string }; link?: { label: string; href: string } }[] = [
  { name: "Made by people", fit: "Already you", ours: "Real women, real stories, no made-up faces. Don't call a post \"human-made\" though, because Ava helps you draft. Say what's true.", proof: { label: "32% trust a brand less when its content is AI-made, 15% more (YouGov, 2026)", href: "https://www.meltwater.com/en/blog/generative-ai-trust-yougov" }, link: { label: "Human touch", href: "/human" } },
  { name: "Shows, not one-off posts", fit: "Already you", ours: "The Real Her is your show. Keep brands out of the conversations, so a guest never feels like an advert.", proof: { label: "57% want original series from brands (Sprout Social survey, 2025)", href: "https://sproutsocial.com/insights/social-media-content-series/" }, link: { label: "Signature series", href: "/series" } },
  { name: "Bosses acting like creators", fit: "Already you", ours: "Big companies are trying to copy what you have: a real founder. Friday's \"I'll go first\" is yours, so film it yourself.", link: { label: "Write Friday's", href: "/reels#write" } },
  { name: "Small circles", fit: "Already you", ours: "Your circles do this. Keep them small and warm, never exclusive, with a free seat at every one.", proof: { label: "About a quarter of US adults belong to an online community on social media (Pew, October 2026)", href: "https://www.pewresearch.org/internet/2026/10/14/online-community-and-connection-in-america/" }, link: { label: "Circles", href: "/website/events" } },
  { name: "Explain, don't sell", fit: "Do more", ours: "Once a month, show how something here is made: a post, a circle, a decision. When you say yes to a brand, tell her why.", link: { label: "Brand Deals", href: "/brand-deals" } },
  { name: "Good taste, shared", fit: "Do more", ours: "Use your one light post a month to share something you love that isn't yours: a book, a woman, a song. Not paid for.", link: { label: "Women to know", href: "/women" } },
  { name: "Brands meeting real life", fit: "Later", ours: "The SBF size of this is a circle in a local bookshop or café. Try one once your online circles are running." },
  { name: "Shocking outdoor adverts", fit: "Not for us", ours: "Loud and strange gets talked about. You're here so she feels less alone." },
];

/** Kept, but outside the twelve months. */
export const LATER = [
  { name: "An Instagram channel", when: "When women keep asking what's next. One short message a week: ask, listen, help, gather." },
  { name: "1:1 coaching", when: "When women ask to work with you, and you have the hours." },
  { name: "Membership", when: "When the same women keep coming back and want somewhere of their own." },
  { name: "Twelve bestie events", when: "One a month, for friends to hold anywhere. The plan is under Website, Events. Start with one of your own." },
  { name: "A day retreat", when: "When a waitlist would fill it before you book anything." },
  { name: "Partners", when: "Brands have their own page now, under Brand Deals. Apply once you've posted steadily for four weeks." },
];

export const TASK_IDS = new Set([LEAD_IN, ...PHASES].flatMap((p) => p.tasks.map((t) => t.id)));

/** The phase for a date in Brisbane: the first before the plan starts, the last once it has ended. */
export function currentPhase(now: Date): Phase {
  const key = new Date(now.getTime() + 10 * 3600_000).toISOString().slice(0, 7);
  if (key <= LEAD_IN.key) return LEAD_IN;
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
  { verdict: "Her marketing", does: "Her work comes in chapters, each with its own mood.", sbf: "Your twelve months are chapters too, each with its own question." },
  { verdict: "Her marketing", does: "She leaves small details for people who pay attention.", sbf: "Keep a few things only regulars know: the good chairs, how you sign off, the question you always ask last." },
  { verdict: "Her marketing", does: "The people who love her made their own traditions.", sbf: "Start one small ritual, such as the question each month, then let the women make it theirs." },
  { verdict: "Her heart", does: "She chose gifts for particular people, with notes written to them.", sbf: "You don't need the gift. The part that matters is that she'd paid attention." },
  { verdict: "Her heart", does: "She thanked her tour's truck drivers with handwritten notes, along with large bonuses.", sbf: "Look after the people nobody sees. How you treat them is the brand." },
  { verdict: "Her heart", does: "She writes the embarrassing, specific truth, so people hear their own life in it.", sbf: "That's your Friday post. Say the part you'd usually leave out." },
  { verdict: "Not for you", does: "Many limited editions, some sold against a countdown.", sbf: "Some of her own fans said they felt pressured. Trust takes years to build and one bad sale to dent." },
  { verdict: "Not for you", does: "Being loved by millions she'll never meet.", sbf: "You can do what she can't: know every woman in the room by name. Small is your advantage." },
];

export const RHYTHM: { day: string; name: string; what: string; format: string; job: string }[] = [
  { day: "Mon", name: "Me too", what: "A tiny, specific moment she thought was only hers.", format: "Reel", job: "She feels seen" },
  { day: "Tue", name: "Say it out loud", what: "A real issue, explained warmly, with a source she can check.", format: "Carousel", job: "She's been waiting to hear it" },
  { day: "Wed", name: "Use this tonight", what: "The words, the checklist, the thing to say.", format: "Carousel", job: "She saves it" },
  { day: "Thu", name: "The letter", what: "\"The letter you'd write if you weren't being polite.\"", format: "Carousel", job: "She sends it to a friend" },
  { day: "Fri", name: "I'll go first", what: "One true thing from you. Your voice and hands are enough, no face needed.", format: "Reel", job: "She trusts you" },
  { day: "Sat", name: "Wear it anyway", what: "Style, beauty or something that made you laugh. Just for fun.", format: "One picture", job: "She smiles" },
  { day: "Sun", name: "Your words", what: "A question, or a good story about a woman, with her yes.", format: "One picture", job: "She answers" },
  { day: "Sun", name: "The Sunday note", what: "One letter, one question, one invitation.", format: "Email", job: "She comes closer" },
];

/** Stories run beside the daily post. Three small ones, no polish. */
export const STORIES_DAILY: [string, string][] = [
  ["Morning", "Something real. Your coffee, your desk, the sky."],
  ["Middle of the day", "A poll or a question box on the day's subject."],
  ["Evening", "Share the post, with one line on why you made it."],
];

/** How a post every day stays possible. */
export const KEEP_GOING: [string, string][] = [
  ["Design seven at a time", "Sunday afternoon, one sitting, the whole week."],
  ["Schedule them together", "Load the week in Meta Business Suite, so a busy day can't stop you."],
  ["Keep three spares", "They're in the Content bank, for the day a plan falls over."],
  ["Save your energy for replies", "The post can go out by itself. Answering her can't."],
];

/** What the owner's saved posts taught, and how each idea fits (or doesn't) with the brand brief. */
export const SAVED_LESSONS: { verdict: "Keep" | "Change" | "Leave"; idea: string; why: string }[] = [
  { verdict: "Keep", idea: "Be a person, not a marketing page", why: "The strongest idea in the set, and already your voice. You go first, on camera, every Friday." },
  { verdict: "Keep", idea: "Shares over likes", why: "A woman sending your post to a friend is connection you can count. It's the main post measure here." },
  { verdict: "Keep", idea: "Posts that last", why: "Use the words women search, such as \"starting over at 45\". The content bank is built for this." },
  { verdict: "Keep", idea: "Seen, taught, trusted, repeat", why: "Your week follows this cycle: Monday, Wednesday, then Thursday and Friday." },
  { verdict: "Keep", idea: "A named weekly series and three pinned posts", why: "A stranger should know who you are and what happens next within ten seconds." },
  { verdict: "Change", idea: "The mix of Reels and carousels", why: "The guides disagree: one says 70% carousels, another 40% Reels. Start at half and half, then follow your own results." },
  { verdict: "Change", idea: "Eight to twelve posts a week", why: "One a day is seven, made in one sitting on Sunday. That leaves energy to answer the women who reply." },
  { verdict: "Change", idea: "Comment a keyword and get a message", why: "Your brief rules out bait. Say plainly where the link is, and answer real messages yourself." },
  { verdict: "Leave", idea: "Launch deadlines and pressure to buy", why: "Urgency works by making people anxious. That's the opposite of what you're here for." },
  { verdict: "Leave", idea: "Before-and-after stories", why: "Healing isn't a makeover. Share a woman's words, with consent, and leave out the transformation." },
];

/** The last Sunday of the month. Half an hour, and each question leads to one decision. */
export const MONTH_REVIEW: { q: string; do: string; href: string; link: string }[] = [
  { q: "Which post did women send to each other?", do: "Make another one the same way.", href: "/analytics#working", link: "Sent and saved" },
  { q: "Which subject did they keep coming back to?", do: "Give it one more post next month.", href: "/analytics#topics", link: "By subject" },
  { q: "What did they say, in their own words?", do: "Choose one line, and ask if you can use it.", href: "/inbox#listening", link: "What women keep saying" },
  { q: "Who came back?", do: "Write to one of them by name.", href: "/inbox", link: "Inbox" },
  { q: "What did you make that nobody needed?", do: "Drop it without guilt.", href: "/library", link: "Library" },
  { q: "How tired are you?", do: "If the answer is very, plan two posts a week for a while.", href: "/planner", link: "Planner" },
];

/** Every saved post and screenshot the owner shared, what was kept from it and where it lives. */
export const SAVED_MAP: { from: string; images: number; kept: { label: string; href: string }[]; left?: string }[] = [
  { from: "The brand that feels like a real person", images: 2, kept: [{ label: "I'll go first, every Friday", href: "/strategy#week" }, { label: "Kindness", href: "/strategy#kind" }], left: "Comment a word to get help." },
  { from: "Prompts: content strategy", images: 1, kept: [{ label: "Twelve months", href: "/strategy#months" }, { label: "One filming day", href: "/reels#film" }, { label: "One piece, used again", href: "/reels#write" }, { label: "The year in eight moments", href: "/reels#formats" }, { label: "Three series", href: "/reels#series" }, { label: "Dates that matter", href: "/strategy#months" }] },
  { from: "Prompts: audience and positioning", images: 1, kept: [{ label: "New Year's Eve Stories", href: "/reels#stories" }, { label: "This is for you if", href: "/reels#formats" }, { label: "What women keep saying", href: "/inbox#listening" }, { label: "Competitors", href: "/competitors" }, { label: "One sentence that says it", href: "/profile#sentence" }, { label: "How it works here", href: "/reels#formats" }], left: "Moving women through buying stages." },
  { from: "Prompts: branding", images: 1, kept: [{ label: "Your story in ten questions", href: "/reels#story" }, { label: "Pinned posts and highlights", href: "/profile" }, { label: "Brand library", href: "/brand" }, { label: "Three things she can see", href: "/brand#values" }, { label: "Three series", href: "/reels#series" }] },
  { from: "Prompts: marketing and sales", images: 1, kept: [{ label: "Welcome letters", href: "/website/newsletter#welcome" }, { label: "A channel, later", href: "/strategy#later" }, { label: "What nearly stops her", href: "/website/events#doubts" }, { label: "A woman who's gone quiet", href: "/inbox#talking" }], left: "Launch deadlines, sales messages, before-and-after stories." },
  { from: "Prompts: Reels and carousels", images: 1, kept: [{ label: "Eleven whole shapes", href: "/reels#formats" }], left: "Before-and-after Reels." },
  { from: "Prompts: earning from it", images: 1, kept: [{ label: "The money rules and calculator", href: "/strategy#later" }], left: "Upgrades and referral rewards, for now." },
  { from: "Prompts: first lines", images: 1, kept: [{ label: "Fourteen ways to start", href: "/reels#starts" }], left: "Lines that tell her she's making mistakes." },
  { from: "Prompts: growing", images: 1, kept: [{ label: "Fifteen minutes a day", href: "/inbox#talking" }, { label: "Words she'd search", href: "/profile#words" }, { label: "Making something together", href: "/inbox#talking" }, { label: "The end-of-month review", href: "/strategy#review" }, { label: "Trend radar", href: "/ava#radar" }] },
  { from: "Prompts: the last page, an advert", images: 1, kept: [], left: "All of it. It sells his service." },
  { from: "Starting a page from zero", images: 5, kept: [{ label: "A post every day and a letter", href: "/strategy#week" }, { label: "Your next seven days", href: "/reels#week" }], left: "Eight to twelve posts a week." },
  { from: "Old approach, better approach", images: 4, kept: [{ label: "Sent and saved, not likes", href: "/analytics#working" }, { label: "Posts that last", href: "/bank" }, { label: "Stories", href: "/reels#stories" }] },
  { from: "Eight Claude skills", images: 2, kept: [{ label: "Write and check a Reel", href: "/reels#write" }, { label: "Your profile", href: "/profile" }, { label: "Trend radar", href: "/ava#radar" }, { label: "Design studio", href: "/create" }], left: "Spotting buyers in the comments." },
  { from: "Thirteen Instagram commands", images: 6, kept: [{ label: "Fourteen ways to start", href: "/reels#starts" }, { label: "Who to answer first", href: "/inbox#talking" }, { label: "Sent and saved more than usual", href: "/analytics#working" }, { label: "Nine kinds of comment", href: "/inbox#talking" }, { label: "Ten places to find her", href: "/inbox#talking" }], left: "Keyword replies and message funnels." },
  { from: "Seven steps with Claude", images: 10, kept: [{ label: "Ten minutes on Sunday", href: "/analytics#sunday" }, { label: "Study a post you loved", href: "/reels#study" }, { label: "Brand library", href: "/brand" }, { label: "Morning research", href: "/news" }, { label: "Write a Reel", href: "/reels#write" }, { label: "The end-of-month review", href: "/strategy#review" }, { label: "Kept for later", href: "/reels#kept" }], left: "Videos made by a computer, and a message sent to everyone who comments." },
  { from: "Seven prompts for Reels", images: 7, kept: [{ label: "Study a post you loved", href: "/reels#study" }, { label: "Sent and saved more than usual", href: "/analytics#working" }, { label: "What Ava needs to know first", href: "/reels#write" }, { label: "Nothing posts until you say yes", href: "/content" }], left: "A keyword that sends a link, and cartoon videos." },
  { from: "20,000 followers in 30 days", images: 7, kept: [{ label: "Is she less alone?", href: "/strategy#measures" }], left: "A follower target, 150 posts in a month and handing over the account." },
  { from: "Five Instagram settings", images: 6, kept: [{ label: "Five settings, five minutes", href: "/profile#settings" }], left: "Two of the five weren't in the pictures, so I chose two that protect the women reading." },
  { from: "100 prompts for 2027", images: 8, kept: [{ label: "Your year on a page", href: "/strategy#page" }, { label: "Ninety minutes, start to finish", href: "/website/events#order" }, { label: "What Ava needs to know first", href: "/reels#write" }, { label: "What could go wrong", href: "/strategy#page" }, { label: "What nobody knows yet, in each brief", href: "/editorial" }], left: "Messages to strangers, launch plans, household budgets and code. Nine of the seventeen pages weren't in the pictures." },
  { from: "Content for growth, content that sells", images: 1, kept: [{ label: "Two jobs", href: "/reels#jobs" }], left: "Before and after, offers and promotions." },
  { from: "A week that publishes itself", images: 1, kept: [{ label: "The week as a list", href: "/planner" }], left: "Posting without you looking first." },
  { from: "A content team on one screen", images: 1, kept: [{ label: "Clips to use again", href: "/brand" }, { label: "Planner", href: "/planner" }, { label: "Library", href: "/library" }, { label: "Kept for later", href: "/reels#kept" }] },
  { from: "A pink life planner", images: 1, kept: [{ label: "Your year on a page", href: "/strategy#page" }], left: "Money, faith and health folders. This studio is for the brand." },
  { from: "150 marketing prompts", images: 1, kept: [{ label: "Four letters around a circle", href: "/website/events#letters" }, { label: "Asking for her words", href: "/website/events#her-words" }, { label: "What women keep saying", href: "/inbox#listening" }, { label: "Welcome letters", href: "/website/newsletter#welcome" }], left: "Adverts that follow her around, sales videos and messages to strangers." },
  { from: "Fourteen things that make a brand tasteful", images: 9, kept: [{ label: "What tasteful means here", href: "/brand#taste" }, { label: "The SBF dictionary", href: "/brand#dictionary" }, { label: "The taste test", href: "/brand#taste-test" }], left: "\"Sell to rich people.\" Tips six to twelve weren't in the pictures." },
  { from: "A brand kit in 90 seconds, an advert", images: 1, kept: [{ label: "Your own colours and type", href: "/brand" }], left: "The kit. You already have a brand, and it took longer than that." },
  { from: "Next month's content in five minutes", images: 4, kept: [{ label: "A suggestion for every day", href: "/planner" }, { label: "A post every day and a letter", href: "/strategy#week" }], left: "Women made by a computer, and a month built around a sale." },
  { from: "A content plan on one page", images: 1, kept: [{ label: "The week as a list", href: "/planner" }, { label: "Kept for later", href: "/reels#kept" }, { label: "Design studio", href: "/create" }, { label: "Sent and saved, not likes", href: "/analytics#working" }, { label: "A post every day and a letter", href: "/strategy#week" }], left: "Follower goals." },
  { from: "A month and a grid on one screen", images: 1, kept: [{ label: "Your grid, beside the month", href: "/planner" }], left: "Countdown posts like \"38 left\"." },
  { from: "A hundred first lines", images: 5, kept: [{ label: "Forty lines in your voice", href: "/reels#lines" }], left: "Lines about income, growing an account, or what she's doing wrong." },
  { from: "Forty little helpers", images: 5, kept: [{ label: "Say it to a podcast", href: "/get-published#podcasts" }, { label: "Circle letters and reminders", href: "/website/events#letters" }, { label: "Four welcome letters", href: "/website/newsletter#welcome" }, { label: "Weekly and monthly reports", href: "/analytics#reports" }, { label: "A Friday wrap-up and nightly backup", href: "/settings" }], left: "Finding leads, sales calls, chasing payments and automatic private messages." },
  { from: "One clip, five openings", images: 1, kept: [{ label: "Say it again", href: "/reels#again" }, { label: "Words she'd search", href: "/profile#words" }], left: "Five to ten a day, and keywords hidden on the video." },
  { from: "Thirty days in five minutes, an advert", images: 1, kept: [{ label: "Your next seven days", href: "/reels#week" }], left: "The follower claim, and a month nobody has read before it goes out." },
  { from: "One AI copy, fifty pages", images: 0, kept: [{ label: "One idea, all the way round", href: "/reels#loop" }, { label: "What Ava is learning", href: "/reels#again" }], left: "The computer-made you, the fifty pages, two posts a day and \"comment a word\"." },
  { from: "Prompts for carousels", images: 10, kept: [{ label: "Before a carousel goes out", href: "/reels#carousel-check" }, { label: "Fourteen ways to start", href: "/reels#starts" }], left: "\"Comment a word\", posts about raising your prices, and before and after." },
  { from: "A resolution worth keeping", images: 1, kept: [{ label: "The year's theme", href: "/strategy#thread" }, { label: "New Year's Eve Stories", href: "/reels#stories" }], left: "Her words. They belong to her." },
  { from: "Marketing predictions for 2027", images: 8, kept: [{ label: "The 2027 predictions", href: "/strategy#predictions" }, { label: "Human touch", href: "/human" }, { label: "Signature series", href: "/series" }, { label: "Circles", href: "/website/events" }, { label: "Ask how it's made", href: "/brand-deals#brands" }], left: "Shocking outdoor adverts. These are one magazine's guesses, not evidence." },
];

export const MONEY_RULES = [
  "Comfort is free. The posts, the podcast and the Sunday note never go behind a payment.",
  "One free seat at every circle, offered quietly, no explanation needed.",
  "Nothing is sold on or beside a post about violence, grief, trauma or suicide. Support details only.",
  "The price is on the page. No countdowns, no \"message me for the price\".",
  "Circles and coaching are not therapy. Say so, and know who to refer to.",
  "If you were paid for it or given it, say so in the first line. Recommend only what you'd tell a friend to buy.",
];

export const DECISIONS = [
  { q: "How many hours a week can you give this?", note: "The plan assumes a post every day, one note and time to reply. On a hard week, use the three spares in the Content bank." },
  { q: "Which parts of your story stay private?", note: "Decide before you film. You can always tell more later, never less." },
];

/** Added to Ava's extra instructions when the owner chooses to. Marked so it is replaced, never doubled. */
export const AVA_MARK_START = "[Strategy, January to December 2027]";
export const AVA_MARK_END = "[End of strategy]";
export const AVA_STRATEGY = `${AVA_MARK_START}
Purpose: help women feel less alone. Before anything else, a post must make one woman feel seen, or give her something she can use tonight.
December 2026: loneliness. 2027 is one real issue a month, built on community and connection: ${PHASES.map((p) => `${p.month}, ${p.title.toLowerCase()}`).join("; ")}.
Through all of 2027: she becomes more of who she already is. Never resolutions, "new year, new you" or fixing herself. Women can be many things at once; name the boxes, never blame her for being in one.
Each month moves through ask, listen, help, gather. End posts with a question a woman could answer in one line, and that is safe to answer in public.
Weekly rhythm, a post every day: Monday "Me too" (Reel, one specific relatable moment). Tuesday "Say it out loud" (carousel, a real issue with a source). Wednesday "Use this tonight" (carousel: script, checklist or how-to). Thursday "The letter you'd write if you weren't being polite" (carousel). Friday "I'll go first" (Reel, the founder's voice, no face needed). Saturday "Wear it anyway" (style, beauty, humour). Sunday "Your words" (a question or a good story), then the Sunday note.
Write to be sent to a friend and saved, not liked. Use words women really search for. Keep posts evergreen unless they answer the news.
Kindness: listen before you advise. In replies, say back one thing she told you before anything else, and don't fix, sell or tell her how to feel. Write as someone who remembers her, never as someone managing an audience.
One next step at most, usually answering the question or the Sunday note. Don't promote coaching, membership, retreats or partners. Never use keyword-comment bait, countdowns or pressure.
Never sell on or beside posts about violence, grief, trauma or suicide: support details only. Never promise healing or describe circles or coaching as therapy. Leave founder details as placeholders for the owner to fill in.
${AVA_MARK_END}`;

export function withAvaStrategy(existing: string): string {
  // Matches any dated version, so an earlier strategy is replaced rather than left beside the new one.
  const s = existing.search(/\[Strategy, [^\]]*\]/);
  const e = existing.indexOf(AVA_MARK_END);
  const own = (s >= 0 && e > s ? existing.slice(0, s) + existing.slice(e + AVA_MARK_END.length) : existing).trim();
  return own ? `${own}\n\n${AVA_STRATEGY}` : AVA_STRATEGY;
}

/* ───────────── The money plan, for later ───────────── */

/** Not calendar months: this starts whenever the owner decides to add something paid. */
export const MONEY_MONTHS = ["Month 1", "Month 2", "Month 3", "Month 4", "Month 5", "Month 6"];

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
    if (Array.isArray(row)) out.volume[key] = MONEY_MONTHS.map((_, i) => num(row[i], 100_000, true));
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
  return MONEY_MONTHS.map((month, i) => {
    const income = OFFERS.reduce((a, o) => a + p.price[o.key] * p.volume[o.key][i], 0);
    const costs = p.running + OFFERS.reduce((a, o) => a + p.cost[o.key] * p.volume[o.key][i], 0);
    const result = income - costs - p.ownPay;
    total += result;
    return { month, income, costs, ownPay: p.ownPay, result, total };
  });
}

/** The first month from which every later month also pays its way, or null. */
export function profitableFrom(rows: MonthResult[]): string | null {
  let from: string | null = null;
  for (const r of rows) from = r.result > 0 ? (from ?? r.month) : null;
  return from;
}

/** The most you'd be out of pocket at any time, set-up included, and when. Month is null if that is before month 1. */
export function lowestPoint(rows: MonthResult[], setup: number): { short: number; month: string | null } {
  let low = { short: setup, month: null as string | null };
  for (const r of rows) if (-r.total > low.short) low = { short: -r.total, month: r.month };
  return low;
}
