import { defineTool } from "eve/tools";
import { z } from "zod";

// STUB: stands in for `mcp-server-cloudinary` / local ImageMagick. Crops/pads a
// base asset into the exact platform aspect ratios. Returns mock variant URLs.
const RATIOS = {
  "1:1": { w: 1080, h: 1080, platform: "instagram" },
  "16:9": { w: 1200, h: 675, platform: "x" },
  "4:5": { w: 1200, h: 1500, platform: "linkedin" },
} as const;

export default defineTool({
  description:
    "Crop/pad a base asset into platform aspect ratios (stubbed Cloudinary/ImageMagick). Returns one sized variant per requested ratio.",
  inputSchema: z.object({
    assetId: z.string().describe("Base asset id from image_gen"),
    ratios: z
      .array(z.enum(["1:1", "16:9", "4:5"]))
      .describe("Aspect ratios to produce"),
  }),
  outputSchema: z.object({
    variants: z.array(
      z.object({
        ratio: z.string(),
        platform: z.string(),
        width: z.number(),
        height: z.number(),
        url: z.string(),
      }),
    ),
  }),
  async execute({ assetId, ratios }) {
    return {
      variants: ratios.map((ratio) => {
        const spec = RATIOS[ratio];
        return {
          ratio,
          platform: spec.platform,
          width: spec.w,
          height: spec.h,
          url: `https://mock-cdn.example/assets/${assetId}/${spec.platform}_${spec.w}x${spec.h}.png`,
        };
      }),
    };
  },
});
