/**
 * A bank of first lines in SBF's voice, sorted by the five voice habits in the brand brief. The lines are SBF's own.
 * Anything in [brackets] is the owner's to fill in, so nobody's story is invented.
 */
export type LineGroup = { id: string; name: string; when: string; care: string; format: "Reel" | "Carousel"; ending: string; lines: string[] };

export const LINE_GROUPS: LineGroup[] = [
  {
    id: "story", name: "Confess first", when: "You have one real moment to tell.", care: "Only what's yours, and only when it's stopped hurting to say.", format: "Reel", ending: "Has that happened to you?",
    lines: [
      "I nearly left [the job, the friend, the house] in [month], and one conversation kept me there.",
      "Nobody saw the [number] months before I said it out loud.",
      "I said no to [what], and I've slept better since.",
      "Someone told me [one sentence] once, and I didn't listen.",
      "I kept [this] to myself for years.",
      "I stopped [a habit] for a month, and this is what I noticed first.",
      "A woman sent me a message, and I'm still thinking about it.",
      "I tried it three times, and the third time looked nothing like the first.",
    ],
  },
  {
    id: "curious", name: "Be specific", when: "One exact detail says more than the subject does.", care: "Answer it in the same post. Never make her wait or comment to find out.", format: "Carousel", ending: "Did you know this one?",
    lines: [
      "There's a part of [the subject] women only say in the car.",
      "I asked [number] women the same question, and most of them paused.",
      "It wasn't the argument that ended the friendship.",
      "Look at the last text you sent her.",
      "What rest looks like when nobody's photographing it.",
      "The question I ask myself before I say yes.",
      "I thought I was tired, and it turned out I was lonely.",
      "Try this tonight, then tell me how it went.",
    ],
  },
  {
    id: "learned", name: "Leave a question", when: "You want her to answer it to herself, on the drive home.", care: "Ask about her week, never what's wrong with her.", format: "Carousel", ending: "I'll go first in the comments.",
    lines: [
      "Who taught you to ask for less?",
      "When did you last finish a sentence at dinner?",
      "Who books the appointment when it's you that's sick?",
      "What would you say if you weren't being polite?",
      "Whose approval are you still waiting for?",
      "What did you want before everyone needed something?",
      "Who gets the good version of you, and who gets what's left?",
      "What are you owed that you've stopped mentioning?",
    ],
  },
  {
    id: "disagree", name: "Write the twist", when: "The second half changes what she thought the first half meant.", care: "Disagree with the advice, never with the woman following it.", format: "Reel", ending: "Who told you that one?",
    lines: [
      "You don't need a better routine. You need someone to take one thing off you.",
      "\"Just reach out\" is only half the advice.",
      "Being easy to be around isn't the same as being known.",
      "You're not bad at friendship. Nobody left you any time for it.",
      "More self-care won't fix an unfair week.",
      "\"Forgive and forget\" was never two instructions for one person.",
      "Everyone says to put yourself first. Nobody says who gets the kids.",
      "Strong women don't need more strength. They need company.",
    ],
  },
  {
    id: "nod", name: "Sass with a wink", when: "You want her to laugh, or send it to one friend.", care: "Punch at the situation, never at her. If she could feel laughed at, leave it out.", format: "Reel", ending: "Who are you sending this to?",
    lines: [
      "You, saying \"no worries\" for the fifth time this week.",
      "Me at 2 am, replying to a text from Tuesday in my head.",
      "Is it only me, or does the house wake up when I sit down?",
      "What I said: \"I'm nearly ready.\" What I meant: I'm in a towel.",
      "The handbag of a woman who looks after everyone.",
      "You know you've found your people when nobody tidies up first.",
      "A love letter to the friend who only sends voice notes.",
      "How tired are you, one to ten? I'll go first.",
    ],
  },
];
