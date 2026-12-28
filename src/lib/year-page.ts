/** 2027 on one page: five answers in the owner's own words. Not resolutions: what to keep, put down and protect. */
export const YEAR_QUESTIONS = [
  { id: "keep", q: "What are you keeping from 2026?", hint: "The part of you, or of this, that worked without being fixed." },
  { id: "down", q: "What drained you, and what are you putting down?", hint: "Name it plainly. You don't have to say why." },
  { id: "refuse", q: "What do you refuse this year?", hint: "One or two things, with the rule that protects you. \"No replies after eight.\"" },
  { id: "enough", q: "What would make 2027 feel like enough?", hint: "Something you could tell a friend about. Not a follower number." },
  { id: "small", q: "What's the smallest version, for a bad week?", hint: "One post and the Sunday note still counts as showing up." },
] as const;

export type YearPage = Partial<Record<(typeof YEAR_QUESTIONS)[number]["id"], string>>;
export const YEAR_LIMIT = 600;

/** Keeps only the known answers, trimmed to length. */
export function cleanYearPage(input: unknown): YearPage {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return Object.fromEntries(YEAR_QUESTIONS.map(({ id }) => [id, typeof o[id] === "string" ? (o[id] as string).trim().slice(0, YEAR_LIMIT) : ""]).filter(([, v]) => v));
}

/** An honest look at how the plan could come apart by June, with one small protection for each. */
export const COULD_GO_WRONG = [
  { risk: "You run out of energy.", guard: "Plan two posts a week before you need to, not after." },
  { risk: "You stop because the numbers are small.", guard: "Look at who answered, not how many. Do it before you open the figures." },
  { risk: "Women tell you harder things than you can hold.", guard: "Decide your reply hours and who you'll point her to, and write both down now." },
  { risk: "It starts sounding like everyone else.", guard: "One Friday post a month that only you could have written." },
  { risk: "You wait for it to look perfect.", guard: "If it's true, kind and readable, it goes out." },
];
