import { getConnector } from "~~/server/connectors";
import { connectorIdParamsSchema, internalConnectionTokenQuerySchema } from "~~/server/schemas/integrations";
import { mintUserToken } from "~~/server/utils/connect";
import { requireInternalRequest } from "~~/server/utils/internal-api";

// Called by the Eve agent (agent/connections/linear.ts) to fetch a valid
// per-user bearer token for an MCP connector. The OAuth flow itself runs in the
// Nuxt app; this just mints/refreshes from the stored connection.
export default defineEventHandler(async (event) => {
  requireInternalRequest(event);

  const { id } = await getValidatedRouterParams(event, connectorIdParamsSchema.parse);
  const { userId } = await getValidatedQuery(event, internalConnectionTokenQuerySchema.parse);

  const connector = getConnector(id);

  try {
    const token = await mintUserToken(connector, userId);
    return { token };
  }
  catch {
    // Not connected (or refresh failed) — let the agent surface a connect prompt.
    throw createError({ statusCode: 404, statusMessage: "Connection not found" });
  }
});
