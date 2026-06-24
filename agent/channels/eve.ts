import type { AuthFn } from "eve/channels/auth";
import { localDev } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";
import { validateSession } from "../lib/session-internal.js";

function appSession(): AuthFn<Request> {
  return async (request) => {
    const user = await validateSession(request.headers.get("cookie") ?? "");
    if (!user) {
      return null;
    }

    return {
      attributes: {
        email: user.email,
        name: user.name,
      },
      authenticator: "app",
      issuer: "app",
      principalId: user.id,
      principalType: "user",
    };
  };
}

export default eveChannel({
  auth: [
    // Accept local CLI / curl / dev TUI during development.
    localDev(),
    // Browser users authenticate with their app session cookie.
    appSession(),
  ],
});
