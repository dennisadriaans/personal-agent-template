import type { H3Event } from "h3";
import { getAuth } from "~~/server/utils/auth";

export async function requireSessionUserId(event: H3Event): Promise<string> {
  const session = await getAuth().api.getSession({
    headers: toWebRequest(event).headers,
  });

  if (!session?.user?.id) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized",
    });
  }

  return session.user.id;
}
