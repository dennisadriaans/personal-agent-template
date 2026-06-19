import { getAuth } from "~~/server/utils/auth";

// Web-standard handler so it runs on both Cloudflare Workers and Node.
// `getAuth()` resolves the request-scoped DB (D1 on CF, libSQL on Node).
export default defineEventHandler(async (event) => {
  const request = toWebRequest(event);
  const response = await getAuth().handler(request);
  return sendWebResponse(event, response);
});
