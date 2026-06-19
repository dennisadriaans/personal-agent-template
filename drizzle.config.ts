import { defineConfig } from "drizzle-kit";

// SQLite dialect covers both targets: Cloudflare D1 and libSQL share it.
// `db:generate` writes migration SQL here; apply it with:
//   - Cloudflare: `wrangler d1 migrations apply <DB> [--local|--remote]`
//   - Node/dev:   `db:migrate:local` (libSQL)
export default defineConfig({
  dialect: "sqlite",
  schema: "./server/db/schema.ts",
  out: "./server/db/migrations/sqlite",
});
