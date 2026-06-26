import { defineDynamic, defineInstructions } from "eve/instructions";
import type { DynamicResolveContext } from "eve/instructions";
import { BASE_INSTRUCTIONS } from "./lib/base-instructions.js";
import { ORCHESTRATOR_INSTRUCTIONS } from "./lib/orchestrator-instructions.js";
import { buildUserContextPrompt, fetchUserContext } from "./lib/memory-internal.js";

// The root agent doubles as the Main Orchestrator for the social-media
// campaign pipeline. Append the orchestrator playbook to every base prompt.
const BASE_WITH_ORCHESTRATOR = `${BASE_INSTRUCTIONS}\n\n---\n\n${ORCHESTRATOR_INSTRUCTIONS}`;

const IMESSAGE_INSTRUCTIONS = `

# iMessage (Sendblue)

- This conversation is over iMessage. There is no browser UI for tool approvals in this thread.
- Answer the user's question directly. Use Linear, weather, and other tools when relevant.
- Do **not** call \`save_memory\` unless the user explicitly asks you to remember or save something.
- If they want to update long-term memory, tell them to edit **Settings → Profile** on the web app.`;

function instructionsForChannel(kind: string | undefined, base: string) {
  if (kind === "sendblue") {
    return `${base}${IMESSAGE_INSTRUCTIONS}`;
  }
  return base;
}

export default defineDynamic({
  events: {
    "session.started": async (_event, ctx: DynamicResolveContext) => {
      const userId = ctx.session.auth.current?.principalId;
      if (!userId || userId.startsWith("eve:")) {
        return defineInstructions({
          markdown: instructionsForChannel(ctx.channel.kind, BASE_WITH_ORCHESTRATOR),
        });
      }

      const context = await fetchUserContext(userId);
      if (!context) {
        return defineInstructions({
          markdown: instructionsForChannel(ctx.channel.kind, BASE_WITH_ORCHESTRATOR),
        });
      }

      const userBlock = buildUserContextPrompt(context);
      return defineInstructions({
        markdown: instructionsForChannel(
          ctx.channel.kind,
          `${BASE_WITH_ORCHESTRATOR}\n\n---\n\n${userBlock}`,
        ),
      });
    },
  },
});
