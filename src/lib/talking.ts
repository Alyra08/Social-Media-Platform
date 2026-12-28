/** How to talk to women online: shown under the community inbox. Follows the strategy's kindness and listening rules. */

/** The order to answer in, when there isn't time for everyone at once. */
export const REPLY_ORDER = [
  { name: "She might not be safe", what: "Before anything else, and in private. Point her to people who are trained." },
  { name: "She told you something hard", what: "Say back one thing she said. Don't fix it, and don't tell your own story yet." },
  { name: "She asked you something", what: "Answer it in the first sentence. If you don't know, say so." },
  { name: "She's new here", what: "Welcome her by name, and mention what she said." },
  { name: "She said thank you", what: "A heart is fine. A real sentence is better when you have the time." },
  { name: "It's cruel or it's spam", what: "Remove it, and don't argue. The other women are reading." },
];

/** What to say on somebody else's post, chosen by what the post is. */
export const COMMENTS = [
  { when: "She's sharing good news", say: "Name the part that took effort.", example: "You kept going after the second no. That's the bit I noticed." },
  { when: "She's having a hard time", say: "Keep her company. No advice unless she asks.", example: "That sounds like a long week to carry by yourself. I'm glad you said it." },
  { when: "She's teaching something", say: "Say what you'll use, and when.", example: "I'm trying the second one with my mum on Sunday." },
  { when: "She's asked a question", say: "Answer it from your own life, in two lines.", example: "For me it was the drive home. Nobody needed anything for ten minutes." },
  { when: "She's made you laugh", say: "Tell her which line did it.", example: "\"The good scissors\" finished me off." },
  { when: "You don't agree", say: "Be curious, or leave it alone.", example: "I've seen it go the other way too. What changed your mind?" },
  { when: "She's lost someone", say: "No silver lining. Let her talk about them if she wants to.", example: "I'm so sorry. I'd love to hear about her, whenever you feel like it." },
  { when: "She's said something brave", say: "Notice what it took, not how strong she is.", example: "That took something to write. I'm glad I read it." },
  { when: "She's made something", say: "Say who you thought of.", example: "Sending this to my sister. She's been looking for exactly this." },
];

export const FIRST_MESSAGES = [
  { name: "To a woman who's commented a few times", text: "Hi [name], you said [the thing she said] last week and I've thought about it since. How did it go?" },
  { name: "To another woman you'd like to make something with", text: "Hi [name], your post about [exact post] said something I haven't seen anyone else say. I run Simply Being Female, a place for women to feel less alone. Would you like to talk about [topic] together, live or in writing? It's fine if it's not for you." },
  { name: "To a woman who's gone quiet", text: "Hi [name], I saw [the thing that reminded you of her] and thought of you. Nothing to answer. I hope [what she was facing] has eased a little." },
  { name: "One follow-up, a week later", text: "Hi [name], just making sure this didn't get lost. No answer needed if the timing's wrong." },
];

export const TALKING_LIMITS = "Write to people because of something they said, never from a list. Follow up once, then leave it. Nothing here is sold in a private message.";
