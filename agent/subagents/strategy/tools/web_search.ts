import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-web-search`. Returns deterministic mock
// trends/hashtags so the POC runs offline without real API keys.
export default defineTool({
  description:
    "Fetch trending hashtags and industry hooks for a topic (stubbed web search). Use during ideation to find viral angles.",
  inputSchema: z.object({
    query: z.string().describe("Topic or keywords to research"),
  }),
  outputSchema: z.object({
    query: z.string(),
    trendingHashtags: z.array(z.string()),
    hooks: z.array(z.string()),
  }),
  async execute({ query }) {
    return {
      query,
      trendingHashtags: [
        "#Sustainability",
        "#EcoFriendly",
        "#GreenTech",
        "#ConsciousConsumer",
        "#FutureOfFashion",
      ],
      hooks: [
        `"${query}" framed as a personal sustainability win is outperforming spec-sheet posts 3:1`,
        "Behind-the-scenes 'how it's made' content is trending for eco product launches",
        "Short founder-voice video hooks are driving the highest save rate this quarter",
      ],
    };
  },
});
