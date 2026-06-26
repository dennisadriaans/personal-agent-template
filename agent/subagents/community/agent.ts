import { defineAgent } from "eve";
import { resolveModel } from "../../lib/model.js";

const { model } = resolveModel();

// Spoke D — Community Engagement & Comment Manager. Runs asynchronously,
// decoupled from publishing: polls comments, scores sentiment, drafts replies
// for positive/neutral and escalates negatives to a human via a ticket.
export default defineAgent({
  description:
    "Community Engagement worker. Polls live-post comments, scores sentiment, drafts brand-aligned replies for positive/neutral comments, and escalates negative/support comments to a human by opening a ticket.",
  model,
});
