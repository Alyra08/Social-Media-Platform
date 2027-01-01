import { canvaRedirectUri } from "./canva";

/** Which accounts to plug in, in what order and why. Requirements read on each company's own pages on 28 December 2026. */
export const PLAN_CHECKED = "28 December 2026";
export type PlugStep = {
  key: string;
  name: string;
  /** Matches the network connections, where there is one. */
  adapter?: string;
  asked?: boolean;
  why: string;
  now: string;
  steps: string[];
  /** Needs the studio on a public web address before the link itself works. */
  hosted?: boolean;
  start: { label: string; href: string };
  source?: { label: string; href: string };
};
export type PlugStage = { title: string; text: string; tint: string; items: PlugStep[] };

export function plugPlan(): PlugStage[] {
  return [
    {
      title: "Start here",
      text: "The four you named. Instagram is home, Facebook follows it, TikTok gets the same Reels, and Canva makes the artwork.",
      tint: "bg-shell",
      items: [
        {
          key: "canva",
          name: "Canva",
          asked: true,
          why: "Your designs come straight into the studio, ready for a caption and a day.",
          now: "Design in Canva and bring the picture back. That works today without linking.",
          steps: [
            "Sign in at canva.com/developers and choose Create an app. Pick who it's for with care, because it can't be changed later. Restricted to your team needs an Enterprise plan, so choose Anyone on Canva. You don't need to list it in their marketplace to begin.",
            "Under Outside Canva, turn on these permissions: design content (read and write), design details (read), assets (read and write) and profile (read).",
            `Add this redirect address: ${canvaRedirectUri()}`,
            "Copy the client ID, and generate a secret. Canva shows the secret once. Paste both into Settings, then press Connect Canva.",
          ],
          start: { label: "Open Canva developers", href: "https://www.canva.com/developers/" },
          source: { label: "Canva's guide", href: "https://www.canva.dev/docs/connect/quickstart/" },
        },
        {
          key: "meta-link",
          name: "Instagram and Facebook, together",
          why: "One post, two places. Once they're linked, Meta's own free scheduler sends each day's post to both.",
          now: "This is all you need for daily posting. Linking the studio itself is a separate job, and it can wait.",
          steps: [
            "In the Instagram app, check the name at the top is simply_being_female. Under Settings, Account type and tools, switch to a professional account if you haven't.",
            "On your profile, tap Edit profile, then Page, then Connect. Sign in with the Facebook login that runs the SBF Page, and choose the Page called Simply Being Female. Never choose a personal profile.",
            "On a computer, open business.facebook.com and choose the Simply Being Female portfolio. Settings should show that Page and simply_being_female, and no personal account.",
            "Press Create post and tick both under Post to. Add the picture and words, then choose a day and time.",
            "Look at both posts on your phone afterwards. That's your proof it's linked.",
            "If it won't link, the usual cause is the wrong Facebook login. An Instagram account can only belong to one Page at a time.",
          ],
          start: { label: "Open Meta Business Suite", href: "https://business.facebook.com/" },
          source: { label: "Linking, step by step", href: "https://help.metricool.com/en/article/linking-facebook-to-instagram-17u655e/" },
        },
        {
          key: "instagram",
          name: "Instagram",
          adapter: "instagram",
          asked: true,
          why: "Where your women are, and where Reels, saves and shares can find new ones.",
          now: "Post by hand from an approved draft. The studio keeps the caption, picture and time ready.",
          steps: [
            "In the Instagram app, switch to the Simply Being Female account and make it a professional one. It's free. Leave your personal account as it is.",
            "Make a Facebook Page for SBF and link the Instagram account to it. This studio signs in through that Page.",
            "At developers.facebook.com, create an app for a business you own. Meta says an app that only serves your own accounts doesn't need its review.",
            "Paste the app ID and secret into Settings, then press Connect. One pair covers both Instagram and Facebook.",
            "Switch the app from Development to Live. While it's in Development, only you can see what it posts.",
          ],
          hosted: true,
          start: { label: "Open Meta developers", href: "https://developers.facebook.com/apps/" },
          source: { label: "Meta's rules on review", href: "https://developers.facebook.com/documentation/instagram-platform/app-review" },
        },
        {
          key: "facebook",
          name: "Facebook",
          adapter: "facebook",
          asked: true,
          why: "Good for events, longer comments and women who don't use Instagram. It takes little extra work.",
          now: "The easiest one to link first. Once it's connected, approved posts go out from this computer while the studio is open.",
          steps: ["Make the SBF Page. You'll need it for Instagram as well.", "Use the same Meta app ID and secret as Instagram.", "Press Connect beside Facebook and tick the SBF Page.", "Send one post, then look for it signed out, or on a friend's phone, to be sure other people can see it."],
          start: { label: "Create a Page", href: "https://www.facebook.com/pages/create" },
        },
        {
          key: "tiktok",
          name: "TikTok",
          adapter: "tiktok",
          asked: true,
          why: "A second home for each Reel, seen mostly by women who don't follow you yet.",
          now: "Post by hand. It's the right choice for now, because videos sent by an app TikTok hasn't audited can only be seen by you.",
          steps: ["Open the SBF account and keep the name for yourself, even if you start posting later.", "Save each Reel without a watermark and post it there too.", "Linking comes last. TikTok needs a secure web address and an audit first."],
          hosted: true,
          start: { label: "Open TikTok", href: "https://www.tiktok.com/signup" },
          source: { label: "TikTok's posting rules", href: "https://developers.tiktok.com/docs/en/content-sharing-guidelines" },
        },
      ],
    },
    {
      title: "Add these next",
      text: "My picks for your strategy. Each one either helps women find you by searching, or keeps them close once they have.",
      tint: "bg-peachcream",
      items: [
        {
          key: "resend",
          name: "The Sunday note, by email",
          why: "The most important one on this list. Followers belong to a platform. Your readers come with you, whatever an app decides.",
          now: "Write the note here. It can't be sent to readers until email is set up.",
          steps: ["You'll need a web address of your own, such as simplybeingfemale.com, if you can get it.", "Open a Resend account and add that address there. They show you what to paste where.", "Paste the Resend key and your From address into Settings."],
          start: { label: "Open Resend", href: "https://resend.com/" },
        },
        {
          key: "pinterest",
          name: "Pinterest",
          adapter: "pinterest",
          why: "About two in three people its ads reach are women. They go there to search and save, so a pin can keep being found.",
          now: "Pin your quote posts and article pictures by hand, with a link back to SBF.",
          steps: ["Open a free business account and make three boards: self-worth, friendship, and hard truths.", "Pin each carousel cover and article picture there.", "Link it once you're pinning often. Pins from a new app are visible only to you until Pinterest upgrades it."],
          hosted: true,
          start: { label: "Open Pinterest for business", href: "https://business.pinterest.com/" },
          source: { label: "Who uses Pinterest", href: "https://datareportal.com/essential-pinterest-stats" },
        },
        {
          key: "youtube",
          name: "YouTube Shorts",
          adapter: "youtube",
          why: "People search YouTube for answers. A Short on loneliness can still help someone who looks for it next winter.",
          now: "Upload the same Reel as a Short by hand, with a plain title she would type.",
          steps: ["Open a channel in SBF's name.", "Upload your best Reel each week. There's no need to film anything extra.", "Link it later to see the numbers here."],
          start: { label: "Open YouTube", href: "https://www.youtube.com/" },
        },
        {
          key: "threads",
          name: "Threads",
          adapter: "threads",
          why: "Words first, and close to Instagram. Use it to try a line before you design it.",
          now: "Post one honest question a week by hand and reply to everyone.",
          steps: ["Sign in with the SBF Instagram account.", "Post the line you're unsure about. If it starts a conversation, make it a carousel.", "It links through the same Meta developer site, with its own pair of keys."],
          hosted: true,
          start: { label: "Open Threads", href: "https://www.threads.net/" },
        },
      ],
    },
    {
      title: "Once the website is live",
      text: "Free tools that show which words bring women to you. There's nothing to plug in until the website is public.",
      tint: "bg-candy",
      items: [
        {
          key: "search",
          name: "Google Search Console",
          why: "Shows the exact words people typed before they found you. That's your next article, in her own words.",
          now: "Nothing to do yet. It needs a public website first.",
          steps: ["Add your web address and prove it's yours.", "Look once a month. Write for the questions that already show up."],
          start: { label: "Open Search Console", href: "https://search.google.com/search-console/about" },
        },
        {
          key: "ga4",
          name: "Google Analytics",
          why: "Shows which posts bring visitors, and which articles they stay to read.",
          now: "Nothing to do yet. It needs a public website first.",
          steps: ["Create a property for the website.", "Paste the property ID and key into Settings, and the numbers appear in Analytics."],
          start: { label: "Open Google Analytics", href: "https://analytics.google.com/" },
        },
      ],
    },
  ];
}

/** Networks the studio can link but SBF doesn't need yet, so she never feels behind for skipping them. */
export const LEAVE_FOR_NOW = [
  { name: "LinkedIn", why: "Come back to it when you want speaking invitations, press or partners." },
  { name: "X", why: "Posting through an app costs money there, and it isn't where this community gathers." },
  { name: "Bluesky", why: "It's easy to link, but it's one more place to answer. Keep your energy for the women already talking to you." },
];
