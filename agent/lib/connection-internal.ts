import { appOrigin, internalHeaders } from "./internal-api.js";

/**
 * Fetch a valid per-user bearer token for an MCP connector from the Nuxt app.
 * Returns undefined when the user has not connected the integration yet.
 */
export async function fetchConnectionToken(
  connectorId: string,
  userId: string,
): Promise<string | undefined> {
  const response = await fetch(
    `${appOrigin()}/api/internal/connections/${encodeURIComponent(connectorId)}/token?userId=${encodeURIComponent(userId)}`,
    { headers: internalHeaders() },
  );

  if (!response.ok) {
    return undefined;
  }

  const { token } = (await response.json()) as { token: string };
  return token;
}
