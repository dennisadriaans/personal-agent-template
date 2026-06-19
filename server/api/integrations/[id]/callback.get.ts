import { getConnector } from "~~/server/connectors";
import { connectorIdParamsSchema } from "~~/server/schemas/integrations";
import { completeConnectFlow } from "~~/server/utils/connect";
import { requireSessionUserId } from "~~/server/utils/session";

// OAuth redirect_uri target. Exchanges the authorization code for tokens, then
// sends the user back to the agent resume URL (or the integrations settings page).
export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, connectorIdParamsSchema.parse);
  const { code, state, error } = getQuery(event);

  const connector = getConnector(id);
  const settingsUrl = `/settings/integrations?connected=${connector.id}`;

  if (error || typeof code !== "string" || typeof state !== "string") {
    return sendRedirect(event, `/settings/integrations?error=${connector.id}`);
  }

  const userId = await requireSessionUserId(event);
  const { resumeUrl } = await completeConnectFlow(connector, userId, code, state);

  return sendRedirect(event, resumeUrl ?? settingsUrl);
});
