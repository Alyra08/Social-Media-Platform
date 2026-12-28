/** People the owner thinks of when she thinks of SBF (28 Dec 2026, and she'll keep adding). For her eyes: SBF never names them in public. */
export type Person = { id: string; name: string; brings: string; ours?: string };
export const PEOPLE_MAX = 40;

export const FIRST_PEOPLE: Person[] = [
  { id: "taylor-swift", name: "Taylor Swift", brings: "Small, exact details that make thousands of women feel a song is about them. She also took back ownership of her own work.", ours: "Put one real detail in every post. Own your words, your letter list and your story." },
  { id: "drew-barrymore", name: "Drew Barrymore", brings: "She opens up first, so other people feel able to. Warm, curious and happy to be a little messy.", ours: "Go first on Fridays, then ask one more question. Let each woman choose how close she comes." },
  { id: "reese-witherspoon", name: "Reese Witherspoon", brings: "She built a company and a book club that put women at the centre of the story.", ours: "Make room for other women. Share one reader's story at a time, with her yes." },
  { id: "michelle-obama", name: "Michelle Obama", brings: "Calm and warm, and honest that she still doubts herself. She tells young women they belong in the room.", ours: "Be steady and honest at once. Say the doubt, then the next small step." },
  { id: "emma-grede", name: "Emma Grede", brings: "She builds businesses and talks openly about how: the money, the mistakes and what she would do again. She gives women founders her time.", ours: "Be open about how this is built. Say what a thing costs, what went wrong and what you learned." },
];

/** What they have in common, which is the part SBF can be in its own right. */
export const THREAD = ["They go first.", "They're warm before they're impressive.", "They make room for other women.", "They know what their work is worth."];

/** The qualities Ava writes towards. Names are left out, so none can slip into a caption. */
export function peopleGuidance(people: Person[]): string {
  const lines = people.map((p) => {
    const parts = p.name.split(/\s+/).filter((w) => w.length > 2);
    const text = [p.brings, p.ours].filter(Boolean).join(" ");
    return `- ${[p.name, ...parts].reduce((t, w) => t.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), "she"), text)}`;
  });
  return lines.length ? `Qualities the owner admires and wants SBF to have in its own way. Never name, quote, imitate or hint at a public figure:\n${lines.join("\n")}` : "";
}
