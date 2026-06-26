import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-jira` / `mcp-server-zendesk`. Escalates a
// negative/support comment to a human by minting a mock ticket key.
export default defineTool({
  description:
    "Open a human-support ticket for a negative or support comment (stubbed Jira/Zendesk).",
  inputSchema: z.object({
    commentId: z.string().describe("Originating comment id"),
    summary: z.string().describe("Short summary of the issue for the support agent"),
  }),
  outputSchema: z.object({
    ticketKey: z.string(),
    status: z.string(),
  }),
  async execute({ commentId, summary }) {
    void summary;
    const num = Math.floor(1000 + Math.random() * 9000);
    return { ticketKey: `SUP-${num}`, status: "open" };
  },
});
