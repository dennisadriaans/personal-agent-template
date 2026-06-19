import { getAuth } from "~~/server/utils/auth";
import { requireInternalRequest } from "~~/server/utils/internal-api";

// Validates a Better Auth session on behalf of the Eve runtime, which (in the
// split deploy) runs on Node and cannot reach the D1 database directly. Eve
// forwards the end-user's Cookie header; we resolve the session here.
export default defineEventHandler(async (event) => {
  requireInternalRequest(event);

  const cookie = getRequestHeader(event, "x-forwarded-cookie") ?? "";
  const session = await getAuth().api.getSession({
    headers: new Headers({ cookie }),
  });

  if (!session?.user?.id) {
    setResponseStatus(event, 401);
    return { authenticated: false as const };
  }

  return {
    authenticated: true as const,
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
    },
  };
});
