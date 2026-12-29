/**
 * Brand Deals: who SBF could work with, and the rules that come before any of it. No server imports.
 * Connection over profit, every single time (owner, 29 Dec 2026).
 */
export const DEALS_CHECKED = "29 December 2026";

/** Every answer has to be yes. */
export const RIGHT_FOR_US = [
  "Do you already use it, or have you tried it properly?",
  "Would you tell a friend about it if nobody paid you?",
  "Is it kind to women, in what it makes and how it sells it?",
  "Can they show how their people are paid and treated?",
  "Can you say what you honestly think, including what you don't like?",
  "Would a woman having a hard week still feel cared for if she saw it?",
];

export const DEAL_STEPS = [
  { id: "post", name: "Post steadily first", what: "A brand looks at your last few weeks before anything else. So does the woman deciding whether to stay.", href: "/planner", link: "Open the planner" },
  { id: "love", name: "Share what you already love", what: "Make one honest post about something you use and tag the brand. If you paid for it yourself, say so.", href: "#words", link: "See the words" },
  { id: "apply", name: "Apply to the ones that fit", what: "Go to them directly. Start with one or two, and only if every question below is a yes.", href: "#brands", link: "See the brands" },
  { id: "found", name: "Make it easy to find you", what: "Keep an email in your bio, and use a creator hashtag on posts about products.", href: "#tags", link: "See the hashtags" },
] as const;

export type BrandGroup = "Causes first" | "Closer to home" | "Further away";
export const BRAND_GROUPS: { name: BrandGroup; note: string }[] = [
  { name: "Causes first", note: "No commission here. These are about the women, and they say the most about who you are." },
  { name: "Closer to home", note: "Brands that sell in Australia and have a way for creators to get in touch." },
  { name: "Further away", note: "International brands. Ask whether they take creators where you live before you apply." },
];

export type Brand = { id: string; group: BrandGroup; name: string; what: string; fit: string; offer: string; ask: string; href: string; button: string };

/** Each one read on its own website on DEALS_CHECKED. "ask" is what the studio couldn't confirm, or what gives pause. */
export const BRANDS: Brand[] = [
  { id: "share-the-dignity", group: "Causes first", name: "Share the Dignity", what: "Australian charity ending period poverty", fit: "Dignity for women who are going without. It could sit at the centre of a month.", offer: "Register to become a Changemaker. No payment is mentioned.", ask: "Ask what they'd need from you, and which of their campaigns is coming up.", href: "https://sharethedignity.org.au/get-involved/influencer-partnerships", button: "Register interest" },
  { id: "panda", group: "Causes first", name: "PANDA Community Champions", what: "Perinatal mental health, Australia", fit: "Mothers who feel alone in what should be a happy time.", offer: "A volunteer role speaking up from experience.", ask: "It's for people who've lived through this, or supported someone who has. Only if that's true for you, and you want to share it.", href: "https://panda.org.au/articles/panda-community-champions", button: "Read about the role" },
  { id: "who-gives-a-crap", group: "Closer to home", name: "Who Gives A Crap", what: "Recycled toilet paper, Melbourne", fit: "Funny, useful and good for people. Very close to your sense of humour.", offer: "Up to 12% on each new customer's order. They answer within 10 business days.", ask: "Ask how much of the profit is given away this year, and to whom.", href: "https://affiliate.whogivesacrap.org/au/", button: "See the program" },
  { id: "boody", group: "Closer to home", name: "Boody", what: "Everyday underwear and basics", fit: "Comfortable, plain and for ordinary days. No makeover promise.", offer: "8% on each sale, through Commission Factory.", ask: "These terms are on their UK page. Ask for the Australian ones, and how their factory workers are paid.", href: "https://www.boody.co.uk/pages/influencer-program", button: "See the program" },
  { id: "love-tea", group: "Closer to home", name: "Love Tea", what: "Organic tea, Victoria", fit: "Two cups and a proper talk. Lovely for a circle.", offer: "A form for events and collaborations. They answer within 10 working days if they can help.", ask: "They're a small family business. Ask for something small, such as tea for one circle.", href: "https://lovetea.com.au/pages/collaborations-and-donations", button: "Open their form" },
  { id: "modibodi", group: "Closer to home", name: "Modibodi", what: "Period and leak-proof underwear", fit: "Periods, birth and menopause, said out loud.", offer: "Up to 10%, through Rakuten.", ask: "Other brands of period underwear have settled court cases over chemicals. Ask Modibodi for its latest test results before you wear or recommend it.", href: "https://www.modibodi.com/pages/become-an-affiliate", button: "See the program" },
  { id: "saalt", group: "Further away", name: "Saalt", what: "Period cups and underwear, US", fit: "A certified B Corp that gives 1% of its revenue to period care where it's needed most.", offer: "Commission for creators. The rate isn't on their page.", ask: "Ask the rate, whether they take creators in Australia, and for test results on the underwear.", href: "https://saalt.com/pages/collab-with-us", button: "See the program" },
  { id: "snag", group: "Further away", name: "Snag", what: "Tights and clothes for every size, UK", fit: "Uses real customers as its models. No shrinking required.", offer: "No set program. They invite ideas from creators at collabs@snagtights.com.", ask: "Ask how the people in their factories are paid. The studio couldn't find it.", href: "https://snagtights.com/pages/collab-with-us", button: "Read their page" },
  { id: "lucy-and-yak", group: "Further away", name: "Lucy & Yak", what: "Bright, comfortable clothes, UK", fit: "Colour and comfort over looking a certain way. They don't ask for a big following.", offer: "10% for affiliates in the UK and US. For anything else: collabs@lucyandyak.com.", ask: "Australia isn't in the affiliate program yet. Reviewers have also questioned factory wages and smaller size ranges, so ask about both.", href: "https://lucyandyak.com/en-au/pages/pr-and-collaborations", button: "Read their page" },
  { id: "bookshop", group: "Further away", name: "Bookshop.org", what: "Books, with money going to local bookshops", fit: "Books by women, and a share for independent shops. Good for a monthly read.", offer: "About 10% on books bought through your link.", ask: "It serves the US and UK. Ask if you can join from Australia, or go to your own local bookshop first.", href: "https://support.bookshop.org/en/support/solutions/articles/65000191390-can-you-explain-bookshop-org-s-affiliate-program-", button: "How it works" },
  { id: "intimina", group: "Further away", name: "Intimina", what: "Intimate health, Sweden", fit: "Pelvic floors, periods and the things nobody explains.", offer: "8 to 10% on sales, with discounts or samples for reviews.", ask: "Try it first, and keep to your own experience. Leave health claims to a doctor.", href: "https://www.intimina.com/affiliates", button: "See the program" },
];

/** Looked at properly and not suggested. Written down so nobody has to check twice. */
export const NOT_YET = [
  { name: "Knix", why: "Warm words about every body, but it settled a US court case over calling its products free of harmful chemicals. It didn't admit wrongdoing.", href: "https://topclassactions.com/lawsuit-settlements/closed-settlements/knix-toxic-chemicals-1-4m-class-action-settlement/" },
  { name: "Organic Basics", why: "A creator club for 1,000 followers and up, but a big clothing group owns it now and its ethics rating is only \"It's a start\".", href: "https://directory.goodonyou.eco/brand/organic-basics" },
  { name: "Beekman 1802", why: "A whole program built on kindness, which is lovely. It's only for people in the US.", href: "https://beekman1802.com/pages/kindness-krew" },
];

/** Where a brand is up to. Hers to change; nothing is ever sent for her. */
export const STAGES = { love: "I use it and love it", applied: "Applied", talking: "Talking", yes: "Working together", no: "Not for us" } as const;
export type Stage = keyof typeof STAGES;
export type OwnBrand = { id: string; name: string; link?: string; why?: string };
export type BrandDeals = { own: OwnBrand[]; stages: Record<string, Stage> };
export const OWN_MAX = 60;

export const TAGS = [
  { tag: "#UGCcreator", when: "You make content a brand can use on its own pages." },
  { tag: "#MicroCreator", when: "Your following is small and close." },
  { tag: "#MicroInfluencer", when: "The older word, which brands still type in." },
  { tag: "#UGCAustralia", when: "For brands looking for someone nearby." },
  { tag: "#WomensHealthCreator", when: "Only on posts about her health or her body." },
  { tag: "#EthicalCreator", when: "For products where how it's made is the point." },
];
export const TAG_RULES = [
  "Instagram allows five hashtags on a post. Use one or two of these and let the rest name the subject.",
  "Keep them for posts about a product. Never put them on a post about grief, violence or someone's story.",
  "Put \"women's community and content creator\" in plain words in your bio too. Brands search words as well as hashtags.",
];

export const READY_WORDS = [
  { id: "bio", name: "The line in your bio", text: "Brands we'd tell a friend about: [your SBF email]" },
  {
    id: "hello",
    name: "The first email to a brand",
    text: "Hi [name],\n\nI'm [your name], and I run Simply Being Female, a community for women who are tired of feeling like it's only them.\n\nI've used [product] for [how long]. What I like is [one true, specific thing].\n\nI only share things I'd tell a friend about, and I always say when something is paid or gifted. If that suits how you work, I'd love to make [one idea, in a sentence] with you.\n\nBefore we go further, could you tell me [your question about how it's made, tested or who makes it]?\n\nHere's where you can see what we do: [your link]\n\n[your name]",
  },
  { id: "love", name: "A post about something you bought", text: "[The sentence she'd search, such as: Period underwear that gets through a heavy day.]\n\nI bought this myself and nobody asked me to post it.\n\n[What it's like on an ordinary day. One thing you love. One thing you don't.]\n\n@[brand]" },
  { id: "gift", name: "A post about something you were given", text: "#ad [Brand] sent me this for free.\n\n[The sentence she'd search.]\n\n[What you honestly think, including what didn't suit you.]\n\n@[brand]" },
];

export const HONEST = [
  { name: "Say it first", what: "Paid, gifted or earning from a link: start the caption with #ad and switch on the paid partnership label. The regulator has called \"gifted\", \"spon\" and \"collab\" less clear.", href: "https://www.accc.gov.au/media-release/scrutiny-of-influencers-and-businesses-for-misleading-advertising-and-online-reviews-continues", link: "What the ACCC says" },
  { name: "Only what's true", what: "Only talk about something you've really used. Don't promise a result, and never a health one.", href: "https://www.accc.gov.au/business/advertising-and-promotions/social-media-promotions", link: "The rules for social media" },
  { name: "Free can still be income", what: "The tax office may count gifts at what they'd sell for. Keep a list from the first one, and ask an accountant about an ABN.", href: "https://www.ato.gov.au/businesses-and-organisations/starting-registering-or-closing-a-business/starting-your-own-business/are-you-in-business/are-you-in-the-business-of-content-creation", link: "What the ATO says" },
  { name: "Read before you sign", what: "Look for how long they can use your face and words, whether you can still work with others, when you're paid, and whether they can change your opinion. They can't." },
];

/** For Ava and every other writer in the studio. */
export const BRAND_POST_RULES = `BRANDS AND PRODUCTS (the owner's standing rule: connection over profit, every time):
Never bring a brand or product into a post unless the owner asked for it. Never say she uses, owns or loves something unless she said so: leave a [bracket] for her own experience.
If it's paid, gifted or earns commission, the caption starts with #ad. If she bought it herself, say that instead.
Say one honest drawback. No pressure, no countdowns, no "you need this", no promise about health or how she'll look. Never use a woman's pain, grief or story to sell anything.
Creator hashtags (such as #UGCcreator) go only on product posts, two at most.`;

const BRANDED = /\b(gifted (by|me)|(sent|gave) me (this|these|it) for free|(use|with) my (discount )?code|affiliate|commission|sponsored|in (paid )?partnership with|brand ambassador|ambassador for)\b/i;
const DISCLOSED = /(^|\s)#ad\b|\bpaid partnership\b/i;
/** True when a caption sounds paid or gifted but doesn't say so clearly near the start. */
export const needsAdLabel = (caption: string) => BRANDED.test(caption) && !DISCLOSED.test(caption.trim().slice(0, 125));
