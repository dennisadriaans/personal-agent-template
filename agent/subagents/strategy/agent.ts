import { defineAgent } from "eve";
import { resolveModel } from "../../lib/model.js";

const { model } = resolveModel();

// Spoke A — Strategy & Ideation. Turns a raw brief into platform-specific
// content angles using (stubbed) web-search and analytics tools.
export default defineAgent({
  description:
    "Strategy & Ideation worker. Researches trends and past performance, then proposes 3 platform-specific content angles for a campaign brief. Hands angles back to the orchestrator.",
  model,
});
