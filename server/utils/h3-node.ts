import type { H3Event } from "h3";

/**
 * Request origin (scheme + host), runtime-agnostic so it works on Cloudflare
 * Workers and Node. Uses h3's `getRequestURL`, which honours x-forwarded-* and
 * the configured base URL.
 */
export function getRequestOrigin(event: H3Event) {
  return getRequestURL(event).origin;
}
