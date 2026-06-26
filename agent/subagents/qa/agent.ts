import { defineAgent } from "eve";
import { z } from "zod";
import { resolveModel } from "../../lib/model.js";

const { model } = resolveModel();

// Spoke C — Quality Assurance & Compliance. Runs a strict 3-step validation and
// returns a structured APPROVED / REJECT verdict the orchestrator routes on.
export default defineAgent({
  description:
    "Quality Assurance worker. Runs a 3-step validation (fact check, inclusivity/guardrails, ambiguity) on draft copy and media. Returns APPROVED or REJECT with specific inline edits.",
  model,
  // Structured verdict so the orchestrator can route deterministically.
  outputSchema: z.object({
    verdict: z.enum(["APPROVED", "REJECT"]),
    factCheck: z.object({ passed: z.boolean(), notes: z.array(z.string()) }),
    inclusivity: z.object({ passed: z.boolean(), notes: z.array(z.string()) }),
    ambiguity: z.object({ passed: z.boolean(), notes: z.array(z.string()) }),
    requiredEdits: z.array(z.string()),
  }),
});
