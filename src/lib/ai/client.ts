import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/**
 * AI integration layer. All model calls go through here.
 * - No ANTHROPIC_API_KEY → `aiEnabled()` is false and callers use clearly-labelled demo generators.
 * - Refusal fallbacks are enabled server-side (`fallbacks: "default"`) so a declined request
 *   is retried on a suitable model inside the same call.
 * - Claude Opus 5.6 needs 30-day data retention at Anthropic (owner agreed 29 Dec 2026). To go back, set SBF_AI_MODEL=claude-opus-5-5.
 */
export const DEFAULT_MODEL = "claude-opus-5-6";
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

let client: Anthropic | null = null;
let clientKey: string | undefined;
export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}
export function getClient(): Anthropic {
  // Rebuilt when the key changes (keys can be added or replaced in Settings without a restart).
  const key = process.env.ANTHROPIC_API_KEY;
  if (!client || clientKey !== key) {
    client = new Anthropic({ maxRetries: 3, timeout: 10 * 60 * 1000 });
    clientKey = key;
  }
  return client;
}
export const model = () => process.env.SBF_AI_MODEL || DEFAULT_MODEL;

export class AiRefusalError extends Error {}

export const NO_CREDIT = "Your AI credit has run out, so Ava can't research or write. Top it up in the Claude Console, under Billing. Everything else in the studio still works.";

/** Turns Anthropic's "credit balance is too low" reply into plain words. Other errors pass through unchanged. */
export function plainAiError(e: unknown): unknown {
  return /credit balance is too low/i.test(e instanceof Error ? e.message : String(e)) ? new Error(NO_CREDIT, { cause: e }) : e;
}
const plainly = (e: unknown): never => {
  throw plainAiError(e);
};

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

/** One structured call: returns data validated against the zod schema. */
export async function structured<S extends z.ZodType>(opts: {
  schema: S;
  system: string; // stable prefix (brand brief etc.) — cached
  task: string; // task-specific instructions
  input: string | Anthropic.Beta.BetaContentBlockParam[]; // text, or text with pictures
  effort?: Effort;
  maxTokens?: number;
}): Promise<z.infer<S>> {
  const format = betaZodOutputFormat(opts.schema);
  // The model can, rarely, stop before its answer fits the shape. That answer is thrown away and asked for once more.
  for (let attempt = 1; ; attempt++) {
    const request = getClient().beta.messages.create({
      model: model(),
      max_tokens: opts.maxTokens ?? 16000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      system: [
        { type: "text", text: opts.system, cache_control: { type: "ephemeral" } },
        { type: "text", text: opts.task },
      ],
      output_config: { effort: opts.effort ?? "medium", format },
      messages: [{ role: "user", content: opts.input }],
    });
    const res = await request.catch(plainly);
    const stop: string | null = res.stop_reason;
    if (stop === "refusal") throw new AiRefusalError("The model declined this request.");
    if (stop === "schema_enforcement_failed" && attempt === 1) continue;
    if (stop !== "end_turn") throw new Error(`The AI didn't finish its answer (${stop}). Nothing was saved. Try again.`);
    // Only the text from whichever model finished: anything before a fallback is a declined, cut-off attempt.
    const answered = res.content.slice(res.content.findLastIndex((c) => c.type === "fallback") + 1);
    return format.parse(answered.map((c) => (c.type === "text" ? c.text : "")).join("")) as z.infer<S>;
  }
}

export type SearchHit = { url: string; title: string; pageAge?: string | null };

/**
 * Web research with Anthropic's server-side web search. Returns the model's notes plus
 * every URL the search tool actually returned, which is used to verify cited sources.
 */
export async function webResearch(opts: { system: string; prompt: string; maxSearches?: number; effort?: Effort }): Promise<{
  notes: string;
  hits: SearchHit[];
}> {
  const c = getClient();
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: opts.prompt }];
  const hits = new Map<string, SearchHit>();
  let notes = "";
  for (let turn = 0; turn < 6; turn++) {
    const stream = c.beta.messages.stream({
      model: model(),
      max_tokens: 64000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
      output_config: { effort: opts.effort ?? "high" },
      tools: [
        {
          type: "web_search_20260209",
          name: "web_search",
          max_uses: opts.maxSearches ?? 20,
          user_location: { type: "approximate", city: "Brisbane", region: "Queensland", country: "AU", timezone: "Australia/Brisbane" },
        },
      ],
      messages,
    });
    const msg = await stream.finalMessage().catch(plainly);
    for (const block of msg.content) {
      if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        for (const r of block.content) {
          if (r.type === "web_search_result") hits.set(r.url, { url: r.url, title: r.title, pageAge: r.page_age ?? null });
        }
      } else if (block.type === "text") {
        notes += block.text;
      }
    }
    if (msg.stop_reason === "refusal") throw new AiRefusalError("The model declined the research request.");
    if (msg.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: msg.content });
      continue;
    }
    break;
  }
  return { notes, hits: [...hits.values()] };
}

/** Normalise a URL for comparison (drop hash, trailing slash, utm params). */
export function normaliseUrl(u: string): string {
  try {
    const url = new URL(u);
    url.hash = "";
    for (const k of [...url.searchParams.keys()]) if (k.startsWith("utm_")) url.searchParams.delete(k);
    return url.toString().replace(/\/$/, "").toLowerCase();
  } catch {
    return u.trim().toLowerCase();
  }
}
