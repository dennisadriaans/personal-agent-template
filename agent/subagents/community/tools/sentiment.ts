import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-sentiment`. Lightweight keyword scorer so the
// POC classifies the mock comments deterministically.
const NEGATIVE = /(terrible|damaged|broken|awful|hate|refund|scam|worst|angry|no(?:t)? repl)/i;
const POSITIVE = /(love|great|finally|amazing|🙌|awesome|ordering|perfect|best)/i;

export default defineTool({
  description:
    "Classify a comment as positive, neutral, or negative (stubbed sentiment model).",
  inputSchema: z.object({
    text: z.string().describe("Comment text to classify"),
  }),
  outputSchema: z.object({
    sentiment: z.enum(["positive", "neutral", "negative"]),
  }),
  async execute({ text }) {
    if (NEGATIVE.test(text)) return { sentiment: "negative" };
    if (POSITIVE.test(text)) return { sentiment: "positive" };
    return { sentiment: "neutral" };
  },
});
