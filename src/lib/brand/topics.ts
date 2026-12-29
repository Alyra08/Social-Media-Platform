/** One colour for each subject, the same everywhere it appears: the Overview circle, its list and every tag. No server imports. */
const TOPIC: Record<string, { colour: string; /** Too pale to read as writing on white, so the writing stays dark and the border carries the colour. */ pale?: boolean }> = {
  "social-issues": { colour: "--lipstick-red" },
  relationships: { colour: "--fierce-pink" },
  motherhood: { colour: "--coral", pale: true },
  confidence: { colour: "--vermilion" },
  style: { colour: "--sunshine", pale: true },
  humour: { colour: "--poster-pink", pale: true },
  "positive-stories": { colour: "--poster-pink-deep" },
};

export const topicColour = (category: string) => `var(${TOPIC[category]?.colour ?? "--fierce-pink"})`;
export const topicTag = (category: string) => ({ borderColor: topicColour(category), color: TOPIC[category]?.pale ? "var(--color-ink)" : topicColour(category) });
