/** Emails around a circle. Drafts to copy: the studio doesn't send these. Brackets are for the owner to fill in. */
export const CIRCLE_LETTERS = [
  { when: "When she says yes", subject: "Your seat is saved", body: "Hi [name],\n\nYou're coming. I'm so pleased.\n\n[Day and date], [time], at [place or link].\n\nThere's nothing to prepare and nothing to bring. You can talk, or you can listen the whole way through. Both count.\n\nIf you'd like to tell me anything first, reply to this. I read them myself.\n\n[Your name]" },
  { when: "The day before", subject: "Tomorrow, come as you are", body: "Hi [name],\n\nWe meet tomorrow at [time]. Here's where: [address, parking and which door, or the link].\n\nWe'll be [number] women. We'll talk about [the issue], we'll finish by [time], and nobody will be made to share.\n\nIf you're nervous, most of us are. I'll be at the door.\n\nIf tomorrow has got away from you, tell me. No reason needed.\n\n[Your name]" },
  { when: "An hour before", subject: "See you at [time]", body: "Hi [name],\n\n[The link, or the address and my number.]\n\nCome late if you need to. Your seat stays yours.\n\n[Your name]" },
  { when: "The day after", subject: "Thank you for being in the room", body: "Hi [name],\n\nI've been thinking about last night. Thank you for [the thing she did or said, between the two of you].\n\nHere's the one thing we said we'd keep: [the line, script or number].\n\nIf last night stirred something up, [support details] is there, and so am I.\n\nThe next one is [date]. No pressure at all.\n\n[Your name]" },
];

/** For asking a woman to share her words. No numbers, no results, no transformation. */
export const ASK_HER = [
  "What was going on the week you came?",
  "What nearly stopped you from coming?",
  "What did someone say that you've remembered since?",
  "What have you said out loud that you hadn't before?",
  "What would you tell a friend who's thinking about it?",
  "Is there anything you'd like me to leave out?",
];
export const HER_YES = "Wait a few days before you ask. Send her the exact words and show her where they'll go. She chooses her name, a first name or none, and she can change her mind later. If she doesn't answer, that's a no.";

/** What can stop a woman coming to a circle, and a plain answer to each. Brackets are for the owner to fill in. */
export const DOUBTS: { she: string; you: string }[] = [
  { she: "I won't know anyone.", you: "Come on your own. I'll meet you at the door and introduce you to someone before you sit down." },
  { she: "I might cry.", you: "Then you'll cry. There are tissues, and nobody will hurry you or make a scene of it." },
  { she: "My problems aren't big enough.", you: "There's no size limit. Tired counts. So does \"I'm not sure what's wrong\"." },
  { she: "What if it gets back to someone I know?", you: "We all agree that what's said stays in the room. I can't promise for every woman there, so share only what you're comfortable with." },
  { she: "Is this therapy?", you: "No. It's women talking honestly. If you need more than that, I'll help you find someone trained." },
  { she: "What will it cost me?", you: "[Free, or the exact price.] It's written down before you say yes, and nothing gets added later." },
];

/** A circle from the door to the goodbye. Ninety minutes. */
export const CIRCLE_ORDER = [
  { minutes: 10, name: "The door", what: "Meet each woman by name. Tea first. Tell her where the bathroom is and that she can leave whenever she likes." },
  { minutes: 5, name: "The promise", what: "What's said here stays here. No fixing, no advice unless she asks, and passing is always fine." },
  { minutes: 10, name: "You go first", what: "The month's question, answered honestly, in under five minutes." },
  { minutes: 40, name: "The room", what: "One woman at a time. Leave the silences alone. Watch for whoever hasn't been asked." },
  { minutes: 10, name: "Something to use", what: "One script, one number or one small plan for the week." },
  { minutes: 10, name: "The last word", what: "Each woman says one thing she's taking home, or nothing at all." },
  { minutes: 5, name: "The goodbye", what: "Say the next date once. Stay until the last car has gone." },
];
