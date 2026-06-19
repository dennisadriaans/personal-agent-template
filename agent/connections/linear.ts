import {
  ConnectionAuthorizationRequiredError,
  defineMcpClientConnection,
} from "eve/connections";
import { fetchConnectionToken } from "../lib/connection-internal.js";

const CONNECTOR_ID = "linear";

// User-scoped auth: the OAuth flow (dynamic client registration + PKCE) runs in
// the Nuxt app's Settings → Integrations. Here we just fetch the per-user token
// from the internal API before each tool call, and prompt the user to connect
// when none exists.
export default defineMcpClientConnection({
  url: "https://mcp.linear.app/mcp",
  description: "Linear workspace: issues, projects, cycles, and comments.",
  auth: {
    principalType: "user",
    getToken: async ({ principal }) => {
      if (principal.type !== "user") {
        throw new ConnectionAuthorizationRequiredError(CONNECTOR_ID);
      }

      const token = await fetchConnectionToken(CONNECTOR_ID, principal.id);
      if (!token) {
        throw new ConnectionAuthorizationRequiredError(CONNECTOR_ID);
      }

      return { token };
    },
  },
});
