import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { type AppDatabase, schema, useDb } from "~~/server/utils/db";

const productionUrl = process.env.BETTER_AUTH_URL?.trim();

function createAuth(db: AppDatabase) {
  return betterAuth({
    baseURL: productionUrl,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: productionUrl ? [productionUrl] : undefined,
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

// Cache keyed by the db handle. On Node there is a single db instance so this
// resolves to one cached auth; on Cloudflare each request brings a fresh D1
// handle, so a new auth is built per request (cheap — it only wires the adapter).
const cache = new WeakMap<object, Auth>();

/**
 * Request-scoped Better Auth instance. Built from {@link useDb} so it works
 * with Cloudflare D1 (per-request binding) and Node libSQL alike.
 */
export function getAuth(): Auth {
  const db = useDb();
  const key = db as unknown as object;
  let instance = cache.get(key);
  if (!instance) {
    instance = createAuth(db);
    cache.set(key, instance);
  }
  return instance;
}
