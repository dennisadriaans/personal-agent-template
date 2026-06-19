import { defineAgent } from "eve";
import { resolveModel } from "./lib/model.js";

const { provider, model } = resolveModel();

export default defineAgent({
  model,
  // Extended thinking is Anthropic-specific; only forward it for Claude.
  ...(provider === "anthropic"
    ? {
        modelOptions: {
          providerOptions: {
            anthropic: {
              thinking: {
                type: "enabled",
                budgetTokens: 2048,
              },
            },
          },
        },
      }
    : {}),
});
