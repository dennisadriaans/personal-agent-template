import { defineAgent } from "eve";
import { resolveModel } from "../../lib/model.js";

const { model } = resolveModel();

// Spoke B.2 — Media Generation. Builds creative assets sized per target layout.
// Uses stubbed image-gen + resize tools. Hands asset manifest back to orchestrator.
export default defineAgent({
  description:
    "Media Generation worker. Generates a base image from a prompt and produces platform-sized variants (1:1, 16:9, 4:5) with alt text. Hands the asset manifest back to the orchestrator.",
  model,
});
