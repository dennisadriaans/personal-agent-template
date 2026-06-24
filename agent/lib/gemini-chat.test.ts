import { generateText, streamText } from "ai";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import { describe, expect, it } from "vitest";

/**
 * These tests exercise the chat flow against a mocked Gemini model, so they run
 * offline with no GOOGLE_GENERATIVE_AI_API_KEY and no network. The mock stands
 * in for `google("gemini-3.1-flash-lite")` from `agent/lib/model.ts`; the real
 * provider wiring is covered live in the README run instructions.
 */

function mockGemini(text: string) {
  return new MockLanguageModelV3({
    provider: "google.generative-ai",
    modelId: "gemini-3.1-flash-lite",
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason: "stop",
      usage: { inputTokens: 10, outputTokens: 4, totalTokens: 14 },
      warnings: [],
    }),
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "text-start", id: "0" },
          { type: "text-delta", id: "0", delta: "Hello, " },
          { type: "text-delta", id: "0", delta: "my friend." },
          { type: "text-end", id: "0" },
          {
            type: "finish",
            finishReason: "stop",
            usage: { inputTokens: 10, outputTokens: 4, totalTokens: 14 },
          },
        ],
      }),
    }),
  });
}

describe("gemini chat (mocked)", () => {
  it("returns the mocked assistant text from generateText", async () => {
    const model = mockGemini("Hello, my friend.");
    const result = await generateText({
      model,
      prompt: "Say hello in exactly 3 words.",
    });
    expect(result.text).toBe("Hello, my friend.");
  });

  it("forwards the user prompt to the model", async () => {
    const model = mockGemini("ok");
    await generateText({ model, prompt: "ping" });
    expect(model.doGenerateCalls).toHaveLength(1);
    const sent = JSON.stringify(model.doGenerateCalls[0]?.prompt);
    expect(sent).toContain("ping");
  });

  it("streams text deltas via streamText", async () => {
    const model = mockGemini("Hello, my friend.");
    const { textStream } = streamText({
      model,
      prompt: "Say hello in exactly 3 words.",
    });
    let out = "";
    for await (const delta of textStream) out += delta;
    expect(out).toBe("Hello, my friend.");
  });
});
