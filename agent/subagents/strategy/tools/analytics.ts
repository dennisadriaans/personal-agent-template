import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-analytics`. Returns mock past-performance
// data keyed by platform so the strategist can cite "what worked before".
export default defineTool({
  description:
    "Query past high-performing post structures for a platform (stubbed analytics DB).",
  inputSchema: z.object({
    platform: z.enum(["linkedin", "x", "instagram"]).describe("Target platform"),
  }),
  outputSchema: z.object({
    platform: z.string(),
    topStructures: z.array(
      z.object({ structure: z.string(), avgEngagement: z.number() }),
    ),
  }),
  async execute({ platform }) {
    const byPlatform: Record<string, Array<{ structure: string; avgEngagement: number }>> = {
      linkedin: [
        { structure: "Story → insight → single CTA", avgEngagement: 0.072 },
        { structure: "Contrarian take + 3 bullet proof points", avgEngagement: 0.061 },
      ],
      x: [
        { structure: "Bold one-liner hook + reply-thread detail", avgEngagement: 0.094 },
        { structure: "Surprising stat → punchline", avgEngagement: 0.081 },
      ],
      instagram: [
        { structure: "First-person mini story + emoji beats", avgEngagement: 0.118 },
        { structure: "Carousel teaser caption", avgEngagement: 0.103 },
      ],
    };
    return { platform, topStructures: byPlatform[platform] ?? [] };
  },
});
