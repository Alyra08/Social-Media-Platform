/** What needs the owner in person, never an automatic answer. No server imports, so pages can use it in the browser. */
const SENSITIVE_PATTERNS: [RegExp, string][] = [
  [/\b(abuse[ds]?|abusive|hit me|hits me|coercive|controlling partner|domestic violence|\bdv\b|family violence)\b/i, "Possible domestic or family violence disclosure"],
  [/\b(suicid|kill myself|self[- ]harm|end it all|don'?t want to (live|be here))/i, "Possible risk to life"],
  [/\b(rape[ds]?|sexual(ly)? assault|harass(ed|ment)|molest)/i, "Sexual harm disclosure or allegation"],
  [/\b(lawyer|legal advice|sue|court|custody|visa|divorce settlement)\b/i, "Legal question"],
  [/\b(doctor|diagnos|medication|symptom|pregnan|miscarr|cancer|prescri|dosage)\w*/i, "Medical question"],
  [/\b(threat|i'?ll find you|watch your back|kill you)\b/i, "Threat"],
  [/\b(scam(med)?|fraud|stole|allegation|accus)/i, "Allegation"],
];

export function detectSensitive(text: string): string | null {
  for (const [re, why] of SENSITIVE_PATTERNS) if (re.test(text)) return why;
  return null;
}
