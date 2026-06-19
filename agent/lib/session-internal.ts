import { appOrigin, internalHeaders } from "./internal-api.js";

export interface ValidatedUser {
  id: string;
  email: string;
  name: string;
}

/**
 * Validate a Better Auth session by calling the Nuxt internal API. Used by the
 * Eve channel auth: in the split deploy Eve runs on Node and can't reach the
 * D1 database, so the app validates the forwarded cookie for us.
 */
export async function validateSession(cookie: string): Promise<ValidatedUser | null> {
  if (!cookie) {
    return null;
  }

  const response = await fetch(`${appOrigin()}/api/internal/session/validate`, {
    method: "POST",
    headers: {
      ...internalHeaders(),
      "x-forwarded-cookie": cookie,
    },
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as
    | { authenticated: true; user: ValidatedUser }
    | { authenticated: false };

  return data.authenticated ? data.user : null;
}
