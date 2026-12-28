/**
 * Good men: men who treat women well, or who work so that others do. For the owner's reference, checked on the web on the
 * date below. `record` says plainly what was and wasn't found, so nobody is called an advocate on the strength of being liked.
 */
export const MEN_CHECKED = "28 December 2026";
export type Man = { id: string; name: string; known: string; from: "you" | "us"; about: string; sbf: string; record: string; source: string; note?: string };

export const MEN: Man[] = [
  { id: "daniel-sloss", name: "Daniel Sloss", known: "Comedian, Scotland", from: "you", about: "The last part of his stand-up show X stops being funny on purpose. He tells how a man in his own group of friends raped a woman they both knew, and he asks men to get involved instead of looking away. He counts himself among the men who should have done more.", sbf: "He talks to men as one of them, and he owns his part first. That's why they stay and listen.", record: "Strong. He has spoken about men's part in stopping sexual violence on stage and in interviews.", source: "https://uproxx.com/tv/daniel-sloss-interview-x-hbo", note: "The story he tells is about a real woman. Share his point, not her details, and put a content note first." },
  { id: "andrew-garfield", name: "Andrew Garfield", known: "Actor, United Kingdom and United States", from: "you", about: "He speaks openly about missing his mother, and has told men they're allowed to feel all of it and to show up for each other. He has said men need to bring tenderness into their lives.", sbf: "Tenderness is a kind of strength. Show a man being gentle without making it a surprise.", record: "He is open about grief and masculinity. We didn't find him campaigning on women's rights, so don't call him an advocate for them.", source: "https://theprint.in/feature/andrew-garfield-calls-shame-that-people-feel-they-must-apologize-to-show-emotion-in-public/2430207" },
  { id: "tom-holland", name: "Tom Holland", known: "Actor, United Kingdom", from: "you", about: "He called it a stupid assumption that a man should be taller than the woman he's with. He has also talked openly about anxiety, and about giving up alcohol.", sbf: "Respect shows in small, everyday things. A man who is at ease beside a woman is worth pointing out.", record: "Kind, and honest about himself. We didn't find him campaigning on women's rights.", source: "https://theindependent.sg/tom-holland-spider-man-says-its-a-stupid-assumption-ridiculous-to-believe-women-should-be-shorter-than-men-in-relationships/" },
  { id: "simon-sinek", name: "Simon Sinek", known: "Writer and speaker on leadership", from: "you", about: "He told a room of women in business that the world is short of leaders who lead like women. He puts listening and empathy at the centre of leading well.", sbf: "What women are often told is too soft is what good leaders are praised for. Say so.", record: "Some. He speaks about how women lead, more than about women's rights.", source: "https://www.inc.com/jana-kasperkevic/women-entrepreneurs-conference-simon-sinek.html", note: "He describes women as a group with shared traits. Women differ, so take the respect and leave the generalising." },
  { id: "chris-martin", name: "Chris Martin", known: "Musician, Coldplay", from: "you", about: "He signed an open letter for International Women's Day warning that women's progress was at risk. His band took Global Citizen and Chime for Change, which campaign for women and girls, on tour with them.", sbf: "Use the room you already have. He gave women's causes a place at his own concerts.", record: "Good. He has put his name and his stage behind campaigns for women and girls.", source: "https://www.rollingstone.com/music/news/beyonce-madonna-pen-letter-for-international-womens-day-w471130" },
  { id: "jay-shetty", name: "Jay Shetty", known: "Podcaster and writer, United Kingdom", from: "you", about: "He made an episode for ambitious women on whether men are put off by success, and told them not to shrink their goals. He and his wife, Radhi, have also talked on air about why so many men feel lonely.", sbf: "The insecurity is his to work through. She doesn't need to be smaller so he can be comfortable.", record: "Mixed. He speaks to women's worth in relationships. We didn't find him campaigning on women's rights.", source: "https://www.jayshetty.me/podcast/are-men-less-attracted-to-successful-women", note: "In 2024 The Guardian questioned parts of his story about being a monk and reported misleading claims on his coaching school's website. Learn from the conversation, and check before you quote or praise him in public." },
  { id: "andy-murray", name: "Andy Murray", known: "Tennis player, Scotland", from: "us", about: "When a reporter forgot that American women had been winning, he corrected him with two words: male player. He hired a woman, Amélie Mauresmo, as his coach, and has said that seeing how she was treated made him a feminist.", sbf: "Two calm words, said at the time, can do more than a speech.", record: "Strong, over many years.", source: "https://olympics.com/en/news/andy-murray-the-voice-for-equality" },
  { id: "jackson-katz", name: "Jackson Katz", known: "Educator, United States", from: "us", about: "His talk, given in 2012 and watched millions of times, argues that calling violence against women a women's issue gives men a reason not to listen. He asks men to speak up in front of other men.", sbf: "Watch the sentence. \"She was hurt\" leaves out who did it.", record: "Strong. This is his life's work.", source: "https://www.ted.com/talks/jackson_katz_violence_against_women_it_s_a_men_s_issue" },
  { id: "daniel-principe", name: "Daniel Principe", known: "Youth advocate, Australia", from: "us", about: "He talks with thousands of boys in Australian schools about respect, consent and what pornography teaches. He begins with what it taught him from the age of 11.", sbf: "Mothers of sons are in your community too. This is a conversation they want help with.", record: "Strong, and close to home.", source: "https://www.sbs.com.au/news/insight/article/porn-taught-me-to-disrespect-women-from-when-i-was-11-now-i-try-to-tell-kids-whats-real/vbk4p7ggx" },
  { id: "hunter-johnson", name: "Hunter Johnson", known: "Co-founder of The Man Cave, Melbourne", from: "us", about: "He and a friend began visiting schools in 2014 to help boys talk about how they feel. That became The Man Cave, a charity that runs programs for boys and young men.", sbf: "Prevention can look like a boy learning the word for what he feels.", record: "Strong. The work is with boys, before harm happens.", source: "https://itstopswithme.humanrights.gov.au/about-the-campaign/ambassadors/hunter-johnson" },
  { id: "denis-mukwege", name: "Denis Mukwege", known: "Surgeon, Democratic Republic of the Congo", from: "us", about: "He founded Panzi Hospital, which has treated tens of thousands of survivors of sexual violence. He shared the Nobel Peace Prize in 2018, and wants men to join the work so women don't carry it alone.", sbf: "He says the women taught him what strength is. Let the credit go to her.", record: "Strong. He has given his working life to it.", source: "https://news.un.org/en/story/2016/03/524722-interview-fate-shaped-injustice-one-mans-mission-help-women-dr-congo" },
  { id: "patrick-stewart", name: "Patrick Stewart", known: "Actor, United Kingdom, 1940 to 2026", from: "us", about: "As a boy he saw his father hurt his mother. He became a patron of Refuge in 2007 and spoke against domestic violence in her name, telling men it was theirs to face.", sbf: "He did for other women what he was too small to do for his mum. That's a story about love.", record: "Strong, for many years.", source: "https://www.salon.com/2013/05/30/patrick_stewart_gives_passionate_response_to_question_about_domestic_violence", note: "He died in October 2026. Write about him in the past tense, and with care for his family." },
];

/** The owner's own position, in her words from 28 December 2026: it's about expecting certain treatment, not hating men. */
export const MEN_LINE = "This was never about hating men. It's about how we expect to be treated.";

export const SAY_IT: { instead: string; say: string }[] = [
  { instead: "Men are the problem.", say: "What he did was wrong, and he chose it." },
  { instead: "Not all men, but…", say: "The good ones already know this. Send it to one of them." },
  { instead: "Know your worth.", say: "You can expect him to ask, to listen and to come back when he said he would." },
  { instead: "Teach your daughters to be careful.", say: "Teach your sons to be kind when no one's watching." },
  { instead: "She was hurt.", say: "He hurt her." },
];

export const MEN_POSTS = [
  "A man who made you feel safe. What did he do?",
  "Five ordinary things a good man does, and none of them cost money.",
  "Thank a man this week: a dad, a brother, a mate, a teacher. Say exactly what for.",
  "What I expect now, that I used to be grateful for.",
  "Raising boys: the sentence I'm trying to say more often.",
  "He spoke up when she wasn't in the room. That's the bit that counts.",
];

export const MEN_FACT = {
  text: "In a 2024 survey of Australian men, about one in four agreed, on average, with old rules such as men having to act tough. So most didn't. Many still felt pressure to follow them.",
  source: "The Man Box 2024, Jesuit Social Services",
  href: "https://cdn.jss.org.au/wp-content/uploads/2024/02/31162257/MR240201-Rigid-ideals-related-to-masculinity-drive-violence-FINAL.pdf",
};

/** Always given to Ava, so a post about hard things never slides into contempt for men, or into excusing harm. */
export const MEN_GUIDANCE =
  "When a piece is about how men treat women: SBF doesn't hate men, it expects women to be treated well. Name the behaviour and who chose it, never men as a whole. Don't soften harm, blame the woman or make excuses. Leave room for good men, and never name a public figure.";
