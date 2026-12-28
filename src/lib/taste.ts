/** What tasteful means for SBF. Follows the brand brief; adds nothing that contradicts it. */
export const TASTE: { rule: string; why: string; ask: string }[] = [
  { rule: "One thing leads", why: "One bright colour, one big line, one small accent. Everything else steps back.", ask: "What do you see first? If there are two answers, take one away." },
  { rule: "Leave more room", why: "Space makes a plain sentence look certain of itself.", ask: "Could a third of this be empty?" },
  { rule: "Look like yourself again", why: "The same red, the same headline letters and the same arches, post after post. She should know it's you before she reads your name.", ask: "Would it sit quietly beside your last nine posts?" },
  { rule: "Every typeface has one job", why: "Cormorant for headlines, Nunito Sans for reading, Anton for one poster line, the script for one word. Nothing new joins.", ask: "Is any letter style here just for decoration?" },
  { rule: "Real women, real light", why: "No power poses, and no women made by a computer. Trust is hard to win back once she's had to wonder.", ask: "Is this a real person who said yes?" },
  { rule: "Stop before it's too much", why: "Two motifs at most. The confetti is lovely because it isn't everywhere.", ask: "What could go, and nobody would miss it?" },
];

/** Two habits for the owner's own eye, away from the studio. */
export const EYE_HABITS = [
  { name: "Save by feeling, not by subject", what: "Keep a board called \"warm\", one called \"dry\" and one called \"unhurried\". After twenty saves, the pattern is your taste." },
  { name: "Then look away", what: "Once you know how SBF looks, mute the accounts you keep copying without meaning to. Follow women for what they say." },
];

/** The ten words SBF owns (from the brand brief), and what each one means here. */
export const DICTIONARY: { word: string; kind: string; means: string }[] = [
  { word: "door", kind: "noun", means: "What you hold open once you're through it." },
  { word: "honest", kind: "adjective", means: "Said plainly, and it cost you a little." },
  { word: "out loud", kind: "adverb", means: "Where a thought stops being only yours." },
  { word: "owed", kind: "adjective", means: "What she's due. Not a favour, not a bonus." },
  { word: "refuse", kind: "verb", means: "To say no, and leave the reason out." },
  { word: "room", kind: "noun", means: "Anywhere women can stop performing. Sometimes it's a comment thread." },
  { word: "seat", kind: "noun", means: "Yours. It was saved before you asked." },
  { word: "table", kind: "noun", means: "Where it gets decided, or where the good biscuits are." },
  { word: "take up space", kind: "verb", means: "To arrive as you are, at full size." },
  { word: "together", kind: "adverb", means: "The opposite of coping quietly." },
];

/** What SBF stands for, as things a woman can see. A starting three drawn from the brand brief. */
export const VALUES: { name: string; seen: string; post: string; line: string }[] = [
  { name: "Honest", seen: "The source goes on screen, and when you get something wrong you say so in the same place.", post: "Something you said that you'd say differently now.", line: "I'd say that differently now." },
  { name: "Kind", seen: "Hard messages get answered before happy ones, and nobody's story is used without her yes.", post: "What you do with the things women tell you.", line: "I read them myself." },
  { name: "Fierce", seen: "You turn down the money, the trend or the joke that would make a woman feel smaller.", post: "Something you refused, and what it cost you.", line: "We said no to that one." },
];

/** Ten that never appear. The copy checker stops these before approval. */
export const NEVER_WORDS = ["empower", "journey", "unlock", "elevate", "game-changing", "girl boss", "slay", "queen", "we're on a mission", "army"];
