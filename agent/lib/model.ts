import type { LanguageModel } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";

/**
 * Resolve the agent model from `AGENT_MODEL`, calling the provider directly
 * (no Vercel AI Gateway). Format: `provider:model-id`.
 *
 *   AGENT_MODEL=anthropic:claude-sonnet-4.6   (default; needs ANTHROPIC_API_KEY)
 *   AGENT_MODEL=google:gemini-2.5-pro          (needs GOOGLE_GENERATIVE_AI_API_KEY)
 *
 * A bare model id with no prefix is treated as Anthropic.
 */
const DEFAULT_MODEL = "anthropic:claude-sonnet-4.6";

export type ModelProvider = "anthropic" | "google";

export interface ResolvedModel {
  provider: ModelProvider;
  model: LanguageModel;
}

export function resolveModel(spec = process.env.AGENT_MODEL?.trim() || DEFAULT_MODEL): ResolvedModel {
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
