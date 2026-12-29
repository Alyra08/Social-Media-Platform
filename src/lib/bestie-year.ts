/**
 * Twelve months, twelve bestie events: the owner's idea, 29 December 2026. The names are the owner's. Seasons flip across the
 * world, so each one has a warm version and a cold one. An idea for now, nothing here is booked or public.
 */
export const BESTIE_YEAR: { month: string; name: string; warm: string; cold: string; note?: string }[] = [
  { month: "January", name: "Manifest and Mimosas", warm: "Breakfast outside. Everyone writes one thing she wants more of.", cold: "The same, at a kitchen table with candles.", note: "Keep it to wishes, not resolutions." },
  { month: "February", name: "Galentine's", warm: "A picnic, and a card for the friend on your left.", cold: "Dinner in, with cards written by hand.", note: "Kind to women on their own that week." },
  { month: "March", name: "Beach Walks and Brunch", warm: "An early walk by the water, then eggs.", cold: "Coats on, a park or a river, then somewhere warm." },
  { month: "April", name: "Garden Party", warm: "Everyone brings one flower and one plate.", cold: "Bring the garden inside: flowers in jars, tea in pots." },
  { month: "May", name: "Spa Day with the Girls", warm: "Feet in a pool, cold drinks, no phones.", cold: "Robes, face masks and somebody's bath salts.", note: "About rest, never about fixing how she looks." },
  { month: "June", name: "Beach Bonfire", warm: "A fire on the sand, where the council allows it.", cold: "A backyard fire pit, blankets and soup in mugs." },
  { month: "July", name: "Boat Day", warm: "A few hours on the water with a licensed skipper.", cold: "A ferry ride and a long lunch at the other end." },
  { month: "August", name: "Italian Summer Dinner Party", warm: "One long table outside, and pasta in big bowls.", cold: "The same table indoors, heater on, pretending it's Sicily." },
  { month: "September", name: "Bubbles, Dancing and Taylor Swift", warm: "A living room floor or a lawn, and everyone picks a song.", cold: "Curtains shut, lamps on, socks for dancing.", note: "Between friends, call it that. On a public or paid event, leave her name off and check the venue's music licence." },
  { month: "October", name: "PJs and Pinot", warm: "Pyjamas on the deck.", cold: "Pyjamas on the couch." },
  { month: "November", name: "Friendsgiving", warm: "Salads, a barbecue and one thank you each.", cold: "A slow roast and one thank you each." },
  { month: "December", name: "Christmas Cocktails and Karaoke", warm: "Outside, with paper crowns.", cold: "Inside, with too many fairy lights.", note: "Save a seat for the woman with nowhere to be." },
];

/** How it could grow, smallest step first. */
export const BESTIE_STEPS: { name: string; what: string }[] = [
  { name: "Start with yours", what: "Hold one with your own friends, and share what it was like. Ask before you post anyone's face." },
  { name: "Give her the plan", what: "Each month, post a simple plan she can use with her own friends: what to bring, what to ask, what to do if only one person comes." },
  { name: "Let her tell us", what: "She holds hers and sends a photo or a line. Share it with her yes, first name and city only." },
  { name: "Her own events, on SBF", what: "Later, women list events near them. This needs the public website, someone to check each listing, and the safety rules below." },
];

export const BESTIE_CARE: string[] = [
  "There's always something good to drink without alcohol, on the same tray.",
  "A free or nearly free version every month.",
  "She can come alone. Someone meets her at the door.",
  "Meet strangers in public places. The full address goes only to women who are coming.",
  "Keep it apart from that month's hard subject. Never promote a party beside a post about violence or grief.",
];
