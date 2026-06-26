import { defineAgent } from "eve";
import { resolveModel } from "../../lib/model.js";

const { model } = resolveModel();

// Spoke B.1 — Copywriting. Takes an approved angle and writes platform-tailored
// post text honoring each platform's constraints. Hands copy back to orchestrator.
export default defineAgent({
  description:
    "Copywriting worker. Writes final post text for X, LinkedIn, and Instagram from an approved content angle, honoring each platform's tone and length constraints.",
  model,
});
