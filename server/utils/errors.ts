// Maps connector/OAuth failures to HTTP errors for the integrations routes.
// (Previously special-cased Vercel Connect error classes; the self-managed
// OAuth client throws plain Errors, so we surface those directly.)
export function throwConnectError(error: unknown): never {
  const message = error instanceof Error ? error.message : "Unknown error";

  if (/not connected|authorization required|no valid token/i.test(message)) {
    throw createError({
      statusCode: 409,
      statusMessage: "Not connected",
      message: "Connect this integration before running a test.",
    });
  }

  throw createError({
    statusCode: 502,
    statusMessage: "Connect error",
    message,
  });
}
