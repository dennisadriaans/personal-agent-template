import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth";

/**
 * Per-user OAuth connection to an MCP connector (e.g. Linear), managed via
 * OAuth 2.1 dynamic client registration + PKCE. Replaces Vercel Connect's
 * hosted token broker. Tokens and the PKCE verifier are stored encrypted
 * (see server/utils/connect-crypto.ts).
 */
export const userConnections = sqliteTable("user_connections", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  /** Connector id from server/connectors.ts (e.g. "linear"). */
  connectorId: text("connector_id").notNull(),

  /** Resolved OAuth server metadata (authorization/token/registration endpoints). */
  authorizationEndpoint: text("authorization_endpoint"),
  tokenEndpoint: text("token_endpoint"),
  registrationEndpoint: text("registration_endpoint"),

  /** Dynamically registered client. clientSecret is encrypted when present. */
  clientId: text("client_id"),
  clientSecret: text("client_secret"),

  /** In-flight authorization: encrypted PKCE verifier + opaque state + redirect. */
  pkceVerifier: text("pkce_verifier"),
  oauthState: text("oauth_state"),
  redirectUri: text("redirect_uri"),
  resumeUrl: text("resume_url"),

  /** Issued tokens (encrypted). */
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  scope: text("scope"),
  /** Access-token expiry, epoch ms. */
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }),

  /** Display label resolved after connect (e.g. workspace name). */
  label: text("label"),

  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => [
  uniqueIndex("user_connections_user_connector_idx").on(table.userId, table.connectorId),
]);
