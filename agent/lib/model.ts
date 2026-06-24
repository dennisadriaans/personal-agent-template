import type { LanguageModel } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { MockLanguageModelV3 } from "ai/test";

/**
 * Resolve the agent model from `AGENT_MODEL`, calling the provider directly
 * (no Vercel AI Gateway). Format: `provider:model-id`.
 *
 *   AGENT_MODEL=anthropic:claude-sonnet-4.6   (default; needs ANTHROPIC_API_KEY)
 *   AGENT_MODEL=google:gemini-2.5-pro          (needs GOOGLE_GENERATIVE_AI_API_KEY)
 *
 * A bare model id with no prefix is treated as Anthropic.
 *
 * Set MOCK_AI=true to skip all API calls and return a static mock response.
 * Useful for local UI development without burning API quota.
 */
const DEFAULT_MODEL = "anthropic:claude-sonnet-4.6";

export type ModelProvider = "anthropic" | "google" | "mock";

export interface ResolvedModel {
  provider: ModelProvider;
  model: LanguageModel;
}

function buildMockModel(): LanguageModel {
  return new MockLanguageModelV3({
    provider: "mock",
    modelId: "mock",
    doGenerate: async () => ({
      content: [{ type: "text", text: "[mock response]" }],
      finishReason: "stop",
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      warnings: [],
    }),
    doStream: async () => {
      const { simulateReadableStream } = await import("ai/test");
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start", id: "0" },
            { type: "text-delta", id: "0", delta: "[mock response]" },
            { type: "text-end", id: "0" },
            { type: "finish", finishReason: "stop", usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 } },
          ],
        }),
      };
    },
  }) as unknown as LanguageModel;
}

export function resolveModel(spec = process.env.AGENT_MODEL?.trim() || DEFAULT_MODEL): ResolvedModel {
  if (process.env.MOCK_AI === "true") {
    return { provider: "mock", model: buildMockModel() };
  }

  const [rawProvider, ...rest] = spec.split(":");
  const id = rest.join(":").trim();

  if (rawProvider === "google") {
    if (!id) throw new Error(`AGENT_MODEL "${spec}" is missing a Google model id.`);
    return { provider: "google", model: google(id) };
  }

  // anthropic explicit, or a bare model id.
  const anthropicId = rawProvider === "anthropic" ? id : spec;
  if (!anthropicId) throw new Error(`AGENT_MODEL "${spec}" is missing an Anthropic model id.`);
  return { provider: "anthropic", model: anthropic(anthropicId) };
}
