import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-google-search` / internal knowledge base.
// Verifies a claim against a tiny mock fact DB. Unknown claims come back
// unverified so the QA agent can exercise its REJECT path.
const KNOWN_FACTS: Array<{ match: RegExp; verified: boolean; source: string }> = [
  { match: /recycled ocean plastic/i, verified: true, source: "kb://product/materials" },
  { match: /carbon[- ]?neutral shipping/i, verified: true, source: "kb://ops/logistics" },
  { match: /50% less water/i, verified: false, source: "kb://product/claims (no record)" },
];

export default defineTool({
  description:
    "Cross-reference a factual or statistical claim against the knowledge base (stubbed fact check). Returns whether the claim is verified.",
  inputSchema: z.object({
    claim: z.string().describe("A single concrete claim to verify"),
  }),
  outputSchema: z.object({
    claim: z.string(),
    verified: z.boolean(),
    source: z.string(),
  }),
  async execute({ claim }) {
    const hit = KNOWN_FACTS.find((f) => f.match.test(claim));
    if (hit) {
      return { claim, verified: hit.verified, source: hit.source };
    }
    // Default: no record found → treat as unverified.
    return { claim, verified: false, source: "kb://no-match" };
  },
});
