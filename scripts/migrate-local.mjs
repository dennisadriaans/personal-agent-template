// Apply Drizzle migrations to the local/self-host libSQL database.
// Cloudflare D1 uses `wrangler d1 migrations apply` instead (db:migrate:d1).
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

const url = process.env.LIBSQL_URL?.trim()
  || `file:${process.cwd()}/.data/db/sqlite.db`;
const authToken = process.env.LIBSQL_AUTH_TOKEN?.trim();

if (url.startsWith("file:")) {
  await mkdir(dirname(url.slice("file:".length)), { recursive: true });
}

const db = drizzle({
  connection: authToken ? { url, authToken } : { url },
});

await migrate(db, { migrationsFolder: "./server/db/migrations/sqlite" });
console.log(`Migrations applied to ${url}`);
process.exit(0);
