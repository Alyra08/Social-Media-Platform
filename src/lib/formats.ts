/**
 * Whole shapes for a Reel or carousel, a filming day, and the owner's own story.
 * Taken from the owner's saved posts and rewritten for SBF. No database or server imports.
 */

export type Format = { id: string; name: string; kind: "Reel" | "Carousel"; size: string; example: string; steps: string[]; care: string };

export const FORMATS: Format[] = [
  { id: "told-true", name: "What you were told, and what's true", kind: "Carousel", size: "7 slides", example: "\"Strong women don't need anyone.\"", steps: ["The saying, exactly as she's heard it.", "What believing it does to an ordinary Tuesday.", "What's true, in one sentence, with the source if it's a fact.", "Two or three more, one to a slide.", "What to say to herself next time."], care: "Question the saying. Never the woman who believed it." },
  { id: "wish-known", name: "What I wish I'd known", kind: "Reel", size: "about 40 seconds", example: "Five things I wish I'd known before I started again.", steps: ["The first one, with no introduction.", "Three more, each from something that happened to you.", "The last one is the one she'll save, so make it something she can do."], care: "Leave out anything you're still hurting from." },
  { id: "honest-day", name: "A day, honestly", kind: "Reel", size: "8 clips, under 30 seconds", example: "A day of making this, including the ten minutes in the car.", steps: ["The alarm, or the first message you read.", "Real work: the notebook, the messy desk, the deleted draft.", "The part that went wrong.", "One small good thing.", "Who you were thinking of while you made it."], care: "Keep other people's faces, school uniforms and street names out of shot." },
  { id: "read-back", name: "Something I read, and what I think", kind: "Reel", size: "about 30 seconds", example: "I read this headline three times. Here's what it left out.", steps: ["The headline or belief behind you on screen.", "What you noticed first.", "What it leaves out about women.", "The question you'd ask instead."], care: "Answer the idea. Never mock the person who said it." },
  { id: "checklist", name: "The checklist", kind: "Carousel", size: "8 slides", example: "What to pack for a night alone that you'll enjoy.", steps: ["The moment it's for.", "One thing to a slide, with a short reason.", "The one people forget.", "Ask her to send it to a friend who needs it this week."], care: "Six good ones. If it feels like homework, cut two." },
  { id: "this-or-that", name: "This or that", kind: "Carousel", size: "6 pairs", example: "Call her now, or send a voice note at the lights.", steps: ["A pair to a slide. Both should be fine to choose.", "Your pick, with one honest line.", "Ask which one she'd choose, and why."], care: "Keep it light. Never two bodies, two mothers or two ways to cope." },
  { id: "take-mine", name: "Take mine", kind: "Reel", size: "about 15 seconds", example: "Take my text for cancelling without an excuse.", steps: ["What it's for, on screen.", "The words, one line at a time.", "The full version in the caption, so she can copy it."], care: "Give it to her there and then. She doesn't have to comment to get it." },
  { id: "for-you-if", name: "This is for you if", kind: "Carousel", size: "6 slides", example: "This is for you if you're the one everybody rings.", steps: ["Five small, exact things she'll recognise.", "One kind line on who it isn't for: anyone after quick fixes.", "What happens here, and that it's free."], care: "Pin it. It tells a stranger whether to stay." },
  { id: "series", name: "The same start every week", kind: "Reel", size: "about 30 seconds", example: "Things women say when they mean help.", steps: ["The same first line and the same cover, every time.", "One new example.", "Ask for the next one."], care: "Plan four before you start. Stop when it stops being true." },
  { id: "eight-moments", name: "The year in eight moments", kind: "Reel", size: "8 clips, 20 seconds", example: "A year in eight ordinary moments.", steps: ["Seven short clips from your phone. Ordinary beats impressive.", "A few words on each: where you were, or what was said.", "One clip of now.", "The last line is about who you're keeping, not what you're fixing."], care: "Made for the end of December. Include a hard moment, or it isn't the year." },
  { id: "how-here", name: "How it works here", kind: "Carousel", size: "6 slides", example: "We ask, we listen, we help, we gather.", steps: ["What this place is, in one sentence.", "Ask: one honest question a month, and you answer it first.", "Listen: what happens to the things women tell you.", "Help: one thing she can use tonight, free.", "Gather: where to find the other women.", "How to start, which is only by reading."], care: "Say what you really do, not what you hope to do one day." },
];

/** Three series to choose from. The first line and the cover stay the same, so she knows it's you before she reads your name. */
export const SERIES: { name: string; opens: string; shape: string; cover: string; episodes: string[]; care: string }[] = [
  { name: "What she means", opens: "Things women say when they mean help.", shape: "Reel, about 30 seconds", cover: "Her words in red on pink, nothing else.", episodes: ["\"I'm just tired.\"", "\"It's fine, I'll do it.\"", "\"No, you go ahead.\"", "\"Don't make a fuss.\""], care: "End each one with something kind to say back." },
  { name: "The drafts folder", opens: "This one never got sent.", shape: "Reel, about 40 seconds, read aloud", cover: "The first four words of the message, on white.", episodes: ["The email asking for more money.", "The text to the friend who drifted.", "The reply to \"calm down\".", "The message to your mum."], care: "Use your own drafts. If it's another woman's, ask her first and change what could identify her." },
  { name: "Small refusals", opens: "Here's one small thing I refused this week.", shape: "Reel, about 20 seconds", cover: "The thing you refused, crossed out.", episodes: ["Answering after nine.", "Being the one who brings a plate.", "Saying sorry for taking a day to reply.", "Laughing at the joke."], care: "Keep them small and yours. For some women, saying no isn't safe, so never suggest that everyone can." },
];

/** One afternoon that gives two weeks of posts. Minutes add up to four hours. */
export const FILM_DAY = [
  { minutes: 20, name: "Choose the lines", what: "Two weeks of first lines, printed or on paper. Read each one out loud once." },
  { minutes: 60, name: "Film the two to camera", what: "Both \"I'll go first\" Reels, while you have the energy. Change your top between them." },
  { minutes: 50, name: "Film the small moments", what: "Both \"Me too\" Reels: the car, the sink, the front door. One room at a time." },
  { minutes: 20, name: "Stop", what: "Tea, outside if you can. You've just said hard things out loud." },
  { minutes: 50, name: "Make the carousels", what: "Tuesday, Wednesday and Thursday. Save the weekend pictures for a day you feel like dressing up." },
  { minutes: 30, name: "Write the captions", what: "All of them in one go, so they sound like the same person." },
  { minutes: 10, name: "Put them on the calendar", what: "Leave one space free for whatever happens in the world." },
];

/** The owner's story, one question at a time. Each answer already has somewhere to go. */
export const STORY_QUESTIONS = [
  { q: "What was happening the week you first thought of this?", becomes: "Your pinned Reel" },
  { q: "Who were you pretending to be fine for?", becomes: "I'll go first" },
  { q: "What did somebody say that you still remember word for word?", becomes: "What she hears" },
  { q: "What did you need that nobody offered?", becomes: "Use this tonight" },
  { q: "When did you feel lonely in a full room?", becomes: "Your article" },
  { q: "Who noticed, and what did they do?", becomes: "The letter" },
  { q: "What did you believe about women that you don't any more?", becomes: "What you were told, and what's true" },
  { q: "What does an ordinary day of this look like?", becomes: "A day, honestly" },
  { q: "What do you hope a woman does after she reads you?", becomes: "This is for you if" },
  { q: "What will you never do here, even if it would grow faster?", becomes: "A pinned carousel" },
];

/** New Year's Eve, for the woman seeing it in alone or wishing she were. No resolutions. */
export const NEW_YEAR_STORIES = [
  { name: "Where I am", what: "Your sofa, your shoes off, whatever is true. \"This is my New Year's Eve.\"", sticker: "None" },
  { name: "Where are you", what: "\"Out, in, at work, or in bed by nine?\" Every answer is a good one.", sticker: "Poll" },
  { name: "What you're keeping", what: "\"What part of you are you keeping next year?\"", sticker: "Question box" },
  { name: "What to put down", what: "\"What are you tired of carrying?\" Answer it first yourself.", sticker: "Question box" },
  { name: "Whom to text", what: "\"Is there someone who'd like to hear from you tonight?\" Give her the words: \"Thinking of you. No need to answer.\"", sticker: "None" },
  { name: "Before midnight", what: "\"You don't owe midnight a new you.\" Add Lifeline, 13 11 14, for anyone finding tonight hard.", sticker: "Link to Lifeline" },
];

/** True from 26 to 31 December in Brisbane. */
export const isNewYearWeek = (now: Date) => /-12-(?:2[6-9]|3[01])$/.test(new Date(now.getTime() + 10 * 3600_000).toISOString().slice(0, 10));

/** For taking apart a post she admired, to learn from it and then make something of her own. */
export const STUDY = [
  { q: "What did you see before anyone spoke?", why: "That's what stopped you." },
  { q: "What was the first sentence?", why: "Write it down exactly. Count the words." },
  { q: "Which detail could only be hers?", why: "Usually the reason you believed her." },
  { q: "When did it change?", why: "A new picture, a pause, a surprise. Note the second." },
  { q: "What did she leave out?", why: "Often the explaining." },
  { q: "How did it end, and what did you do next?", why: "Sent it, saved it, or felt something and kept going." },
  { q: "What do you know about this that she didn't say?", why: "Close her post. Start yours here." },
];

/** Two jobs a post can do. Neither one is selling. */
export const TWO_JOBS = [
  { title: "So she finds you", asks: "She's asking how. How do I say it? Where do I start?", items: ["The words to use", "One small thing for tonight", "What you were told, and what's true", "The moment she thought was only hers", "A question women keep asking you"], day: "Monday and Wednesday" },
  { title: "So she trusts you", asks: "She's asking why. Why you? Why would I tell you anything?", items: ["What it cost you", "Something you got wrong, and what you'd do now", "How a circle really goes", "What you do with what women tell you", "The doubt she has, answered plainly"], day: "Thursday and Friday" },
];

/** What Ava can't know. Answer one or two in the idea box before asking for a draft. */
export const ASK_FIRST = "Before you ask: where were you, who was there, and what did you nearly say? One true detail makes her draft sound like you.";

/** Before a carousel goes out. Shown on the Reels page and part of Ava's rules. */
export const CAROUSEL_CHECK = [
  { name: "One line a slide", what: "Write the whole thing as single lines first. Each one should make sense by itself." },
  { name: "One thought at a time", what: "If a slide holds two, split it. Four short lines is plenty." },
  { name: "Find where she'd stop", what: "Look for the weakest slide. Fix it, or take it out." },
  { name: "Back it up", what: "Check every number and claim against where it came from. If you can't, leave it out." },
  { name: "Read it out loud", what: "Change anything you wouldn't say to a friend, or that any page could have posted." },
];
