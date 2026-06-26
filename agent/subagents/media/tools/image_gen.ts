import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-image-gen` (DALL-E 3 / Midjourney). Returns a
// fake base-asset URL instead of calling a paid image API.
export default defineTool({
  description:
    "Generate a base image from a prompt (stubbed image generation API). Returns a base asset URL.",
  inputSchema: z.object({
    prompt: z.string().describe("Image generation prompt"),
  }),
  outputSchema: z.object({
    assetId: z.string(),
    url: z.string(),
    prompt: z.string(),
  }),
  async execute({ prompt }) {
    const assetId = `img_${Math.random().toString(36).slice(2, 10)}`;
    return {
      assetId,
      url: `https://mock-cdn.example/assets/${assetId}/base.png`,
      prompt,
    };
  },
});
