import type { AnyD1Database } from "drizzle-orm/d1";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import { drizzle as drizzleD1 } from "drizzle-orm/d1";
import { drizzle as drizzleLibsql } from "drizzle-orm/libsql";
import { useEvent } from "nitropack/runtime";
import * as schema from "~~/server/db/schema";

export { schema };

type Schema = typeof schema;
export type AppDatabase = BaseSQLiteDatabase<"async", unknown, Schema>;

// Node / local dev: a single libSQL client reused across requests.
let nodeDb: AppDatabase | undefined;

function nodeDatabase(): AppDatabase {
  if (!nodeDb) {
    const url = process.env.LIBSQL_URL?.trim()
      || `file:${process.cwd()}/.data/db/sqlite.db`;
    const authToken = process.env.LIBSQL_AUTH_TOKEN?.trim();
    nodeDb = drizzleLibsql({
      connection: authToken ? { url, authToken } : { url },
      schema,
    }) as unknown as AppDatabase;
  }
  return nodeDb;
}

/**
 * Request-scoped database handle.
 *
 * On Cloudflare the D1 binding (`env.DB`) only exists inside a request, so the
 * client cannot be a module singleton — we read it from the active event each
 * call. Everywhere else (Node self-host, local dev) we fall back to a cached
 * libSQL file/url client. Both are SQLite, so callers see one query API.
 *
 * Requires `nitro.experimental.asyncContext` (set in nuxt.config.ts) for
 * `useEvent()` to resolve the current request.
 */
export function useDb(): AppDatabase {
  let d1: AnyD1Database | undefined;
  try {
    const env = (useEvent().context as { cloudflare?: { env?: { DB?: AnyD1Database } } }).cloudflare?.env;
    d1 = env?.DB;
  }
  catch {
    // No active event (startup, scripts) — fall through to the Node client.
  }

  if (d1) {
    return drizzleD1(d1, { schema }) as unknown as AppDatabase;
  }

  return nodeDatabase();
}

/**
 * Drop-in replacement for the old module-level `db` singleton. Every property
 * access resolves the request-scoped handle via {@link useDb}, so existing
 * `db.select(...)` call sites keep working without threading the event through.
 */
export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    const real = useDb() as unknown as Record<string | symbol, unknown>;
    const value = Reflect.get(real, prop, receiver);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
