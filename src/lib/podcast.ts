/** The owner's podcast idea (28 Dec 2026): "I don't want to know them as the famous person, I want to know who they are." */
export const PODCAST = {
  promise: "We meet her before we hear what she's known for.",
  idea: "Every episode starts with a woman and no introduction. No job title, no awards, no list of what she's done. You spend half an hour getting to know her, and only at the very end does she say what the world knows her for. If she isn't known for anything at all, that's a good episode too.",
};

export const NAMES: { name: string; why: string }[] = [
  { name: "The Real Her", why: "Your own question, turned into a name. It matches your signature series, so each one leads to the other. This is my pick." },
  { name: "Who Is She, Really", why: "Sounds like a friend leaning in." },
  { name: "Before the Applause", why: "Points to the life behind the famous part." },
];
export const NAMES_NOTE = "One web search on 28 December 2026 found no podcast with these exact names. Search Apple Podcasts, Spotify and the trade mark register yourself before you choose.";

export const SHAPE: { time: string; what: string; say: string }[] = [
  { time: "The first minute", what: "Only her first name, and her voice.", say: "This is Ana. I'm not going to tell you what she does." },
  { time: "To 10 minutes", what: "The small, ordinary things.", say: "What does your kitchen look like right now?" },
  { time: "To 25 minutes", what: "The part she rarely gets asked about. One subject, not her whole life.", say: "When did you last change your mind about yourself?" },
  { time: "To 32 minutes", what: "The people who hold her up.", say: "Who do you ring first?" },
  { time: "The last 3 minutes", what: "Now she says what she's known for, in her own words.", say: "So, what do people usually say when they introduce you?" },
];

export const QUESTIONS: { title: string; tint: string; asks: string[] }[] = [
  { title: "Who she is at home", tint: "bg-shell", asks: ["Who are you when nobody needs anything from you?", "What's on the kitchen bench right now?", "What do your oldest friends call you?", "What do you do badly and love anyway?", "What would your sister say we've got wrong about you?"] },
  { title: "The bit she rarely says", tint: "bg-peachcream", asks: ["What do people thank you for that isn't really you?", "When did you last feel lonely with people in the room?", "What are you still a little embarrassed to want?", "Which story about you is true, and still not the whole truth?", "What did it cost, and would you pay it again?"] },
  { title: "Who she was", tint: "bg-rosemist", asks: ["What were you like at eleven?", "Who first told you that you were too much?", "What did you stop doing because someone laughed?", "What would that girl think of your life today?", "What did your mother never say out loud?"] },
  { title: "Who holds her", tint: "bg-candy", asks: ["Who do you ring first?", "Which friendship did you have to grieve?", "Tell me about a man who has treated you well.", "Who sees you tired?", "How do you like to be looked after?"] },
  { title: "What's next for her", tint: "bg-peach", asks: ["What have you finally put down?", "What do you expect now, that you used to be grateful for?", "What are you allowed to be, that you weren't before?", "What would you like us to call you?", "What did you hope I'd ask?"] },
];

export const CARE = [
  ["She hears it first.", "Send her the finished episode. She can take anything out, right up to the day it's released, and doesn't have to say why."],
  ["Send the questions ahead.", "Ask what's off the table before you record. Then leave it off, even if she raises it."],
  ["Look after hard subjects.", "Add a content note and the right support line. Check on her the next day."],
  ["Get her yes in writing.", "One plain page: what it's for, where it will be, and that she can change her mind before release."],
];

export const FIRST_THREE = [
  ["Pick three women you already know", "Not known names. A nurse, a neighbour, your aunt. They'll show you whether the idea works."],
  ["Record on a phone in a small, soft room", "A bedroom or a parked car sounds better than a kitchen. Two people, two phones, close to each of you."],
  ["Listen back before you spend anything", "If you'd send it to a friend, make the next one. If not, change the questions."],
  ["Then once a month, not every week", "Match each episode to that month's subject. One talk becomes an episode, three short clips, a carousel and a Sunday note."],
];

export const PODCAST_FACT = { text: "More than half of Australians aged ten and over now listen to a podcast each month.", source: "The Infinite Dial 2026, reported by Mediaweek", href: "https://www.mediaweek.com.au/radio/infinite-dial-australia-2026-radio-podcasting-milestone" };

export const STAGES = ["Thinking of her", "Asked", "She said yes", "Recorded", "Released"] as const;
export type Stage = (typeof STAGES)[number];
export type Guest = { id: string; name: string; why: string; stage: Stage };
export const GUESTS_MAX = 100;

export const inviteMessage = (name = "") =>
  `Hi${name.trim() ? ` ${name.trim().split(/\s+/)[0]}` : ""}, I'm starting a small podcast with Simply Being Female, and I'd love you to be one of the first women on it. It isn't about your job or anything you've achieved. I just want people to meet you. It would be about 40 minutes, wherever you feel comfortable. I'd send you the questions first, and you'd hear it before anyone else and could take anything out. If it isn't for you, that's completely fine.`;
