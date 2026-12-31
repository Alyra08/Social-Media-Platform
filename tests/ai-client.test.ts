import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const create = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real = await orig<typeof import("@anthropic-ai/sdk")>();
  return { ...real, default: class { beta = { messages: { create } }; } };
});
import { AiRefusalError, DEFAULT_MODEL, structured } from "@/lib/ai/client";

const text = (t: string) => ({ type: "text", text: t });
const reply = (stop_reason: string, ...content: unknown[]) => ({ stop_reason, content });
const ask = () => structured({ schema: z.object({ line: z.string() }), system: "s", task: "t", input: "i" });

describe("structured AI answers", () => {
  beforeEach(() => vi.stubEnv("SBF_AI_MODEL", ""));
  afterEach(() => { create.mockReset(); vi.unstubAllEnvs(); });

  it("uses the default model and returns the checked answer", async () => {
    create.mockResolvedValueOnce(reply("end_turn", { type: "thinking", thinking: "" }, text('{"line":"Hello."}')));
    expect(await ask()).toEqual({ line: "Hello." });
    expect(create.mock.calls[0][0].model).toBe(DEFAULT_MODEL);
  });

  it("throws away an unfinished answer and asks once more, never twice", async () => {
    create.mockResolvedValueOnce(reply("schema_enforcement_failed", text('{"li'))).mockResolvedValueOnce(reply("end_turn", text('{"line":"Second."}')));
    expect(await ask()).toEqual({ line: "Second." });
    create.mockReset();
    create.mockResolvedValue(reply("schema_enforcement_failed", text('{"li')));
    await expect(ask()).rejects.toThrow(/didn't finish/);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("never uses an answer that was cut off or declined", async () => {
    create.mockResolvedValueOnce(reply("max_tokens", text('{"line":"Half"}')));
    await expect(ask()).rejects.toThrow(/didn't finish/);
    create.mockResolvedValueOnce(reply("refusal"));
    await expect(ask()).rejects.toBeInstanceOf(AiRefusalError);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("reads only the model that finished when another stepped in", async () => {
    create.mockResolvedValueOnce(reply("end_turn", text('{"line":"cut'), { type: "fallback" }, text('{"line":"Whole."}')));
    expect(await ask()).toEqual({ line: "Whole." });
  });

  it("says plainly when the AI credit has run out", async () => {
    create.mockRejectedValueOnce(new Error('400 {"error":{"message":"Your credit balance is too low to access the Anthropic API."}}'));
    await expect(ask()).rejects.toThrow(/AI credit has run out/);
    create.mockRejectedValueOnce(new Error("503 overloaded"));
    await expect(ask()).rejects.toThrow("503 overloaded");
  });

  it("refuses an answer in the wrong shape", async () => {
    create.mockResolvedValueOnce(reply("end_turn", text('{"line":4}')));
    await expect(ask()).rejects.toThrow();
  });
});
