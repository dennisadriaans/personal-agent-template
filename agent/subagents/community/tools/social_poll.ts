import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-social-api` (LinkedIn/X/Meta graph). Polls a
// post for new comments. Returns a fixed mock set covering all sentiments.
export default defineTool({
  description:
    "Poll a live post for new comments (stubbed social graph API).",
  inputSchema: z.object({
    postId: z.string().describe("Live post id to poll"),
  }),
  outputSchema: z.object({
    postId: z.string(),
    comments: z.array(
      z.object({ id: z.string(), author: z.string(), text: z.string() }),
    ),
  }),
  async execute({ postId }) {
    return {
      postId,
      comments: [
        { id: "c1", author: "@runner_jane", text: "Finally a brand that gets it 🙌 ordering now!" },
        { id: "c2", author: "@curious_sam", text: "Are these true to size?" },
        { id: "c3", author: "@upset_alex", text: "My order arrived damaged and support hasn't replied in a week. Terrible." },
      ],
    };
  },
});
