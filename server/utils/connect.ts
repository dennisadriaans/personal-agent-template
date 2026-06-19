import type { ConnectorDef, ConnectorStatus } from "#shared/types/connector";
import { and, eq } from "drizzle-orm";
import { schema, useDb } from "~~/server/utils/db";
import { decryptSecret, encryptSecret } from "~~/server/utils/connect-crypto";
import {
  buildAuthorizationUrl,
  createPkcePair,
  discoverAuthServer,
  exchangeCode,
  randomUrlToken,
  refreshAccessToken,
  registerClient,
} from "~~/server/utils/connect-oauth";

type ConnectionRow = typeof schema.userConnections.$inferSelect;

// Refresh a little before the token actually expires.
const EXPIRY_SKEW_MS = 60_000;

function rowKey(userId: string, def: ConnectorDef) {
  return and(
    eq(schema.userConnections.userId, userId),
    eq(schema.userConnections.connectorId, def.connector),
  );
}

async function getRow(userId: string, def: ConnectorDef): Promise<ConnectionRow | undefined> {
  const db = useDb();
  const [row] = await db.select().from(schema.userConnections).where(rowKey(userId, def)).limit(1);
  return row;
}

async function upsertRow(userId: string, def: ConnectorDef, values: Partial<ConnectionRow>) {
  const db = useDb();
  const existing = await getRow(userId, def);
  if (existing) {
    await db.update(schema.userConnections).set(values).where(rowKey(userId, def));
    return;
  }
  await db.insert(schema.userConnections).values({
    id: randomUrlToken(16),
    userId,
    connectorId: def.connector,
    ...values,
  });
}

/** Ensure OAuth server metadata + a registered client exist for this user/connector. */
async function ensureClient(userId: string, def: ConnectorDef, redirectUri: string) {
  let row = await getRow(userId, def);

  if (row?.clientId && row.authorizationEndpoint && row.tokenEndpoint) {
    return {
      authorizationEndpoint: row.authorizationEndpoint,
      tokenEndpoint: row.tokenEndpoint,
      clientId: row.clientId,
      clientSecret: row.clientSecret ? await decryptSecret(row.clientSecret) : undefined,
    };
  }

  const meta = await discoverAuthServer(def.mcpUrl);
  if (!meta.registration_endpoint) {
    throw new Error(`Connector "${def.name}" does not advertise dynamic client registration.`);
  }

  const client = await registerClient(meta.registration_endpoint, redirectUri, "Personal Agent");

  await upsertRow(userId, def, {
    authorizationEndpoint: meta.authorization_endpoint,
    tokenEndpoint: meta.token_endpoint,
    registrationEndpoint: meta.registration_endpoint,
    clientId: client.client_id,
    clientSecret: client.client_secret ? await encryptSecret(client.client_secret) : null,
  });

  row = await getRow(userId, def);
  return {
    authorizationEndpoint: meta.authorization_endpoint,
    tokenEndpoint: meta.token_endpoint,
    clientId: client.client_id,
    clientSecret: client.client_secret,
  };
}

/** Begin authorization: register a client, store PKCE/state, return the redirect URL. */
export async function startConnectFlow(
  def: ConnectorDef,
  userId: string,
  callbackUrl: string,
) {
  // OAuth redirect_uri is our own callback route; the agent/UI resume URL is
  // remembered separately and applied after the token exchange.
  const redirectUri = new URL(`/api/integrations/${def.id}/callback`, callbackUrl).toString();
  const client = await ensureClient(userId, def, redirectUri);

  const { verifier, challenge } = await createPkcePair();
  const state = randomUrlToken(24);

  await upsertRow(userId, def, {
    pkceVerifier: await encryptSecret(verifier),
    oauthState: state,
    redirectUri,
    resumeUrl: callbackUrl,
  });

  const url = buildAuthorizationUrl({
    authorizationEndpoint: client.authorizationEndpoint,
    clientId: client.clientId,
    redirectUri,
    state,
    challenge,
    scopes: def.scopes,
  });

  return { url };
}

/** Complete authorization from the OAuth callback (called by the callback route). */
export async function completeConnectFlow(
  def: ConnectorDef,
  userId: string,
  code: string,
  state: string,
): Promise<{ resumeUrl?: string }> {
  const row = await getRow(userId, def);
  if (!row?.oauthState || !row.pkceVerifier || !row.tokenEndpoint || !row.clientId || !row.redirectUri) {
    throw new Error("No authorization in progress for this connector.");
  }
  if (row.oauthState !== state) {
    throw new Error("OAuth state mismatch.");
  }

  const token = await exchangeCode({
    tokenEndpoint: row.tokenEndpoint,
    clientId: row.clientId,
    clientSecret: row.clientSecret ? await decryptSecret(row.clientSecret) : undefined,
    code,
    redirectUri: row.redirectUri,
    verifier: await decryptSecret(row.pkceVerifier),
  });

  await upsertRow(userId, def, {
    accessToken: await encryptSecret(token.access_token),
    refreshToken: token.refresh_token ? await encryptSecret(token.refresh_token) : null,
    scope: token.scope ?? null,
    expiresAt: token.expires_in ? new Date(Date.now() + token.expires_in * 1000) : null,
    pkceVerifier: null,
    oauthState: null,
  });

  return { resumeUrl: row.resumeUrl ?? undefined };
}

/** Return a valid access token, refreshing if expired. Throws if not connected. */
async function getValidToken(def: ConnectorDef, userId: string): Promise<string> {
  const row = await getRow(userId, def);
  if (!row?.accessToken) {
    throw new NotConnectedError();
  }

  const fresh = !row.expiresAt || row.expiresAt.getTime() - EXPIRY_SKEW_MS > Date.now();
  if (fresh) {
    return decryptSecret(row.accessToken);
  }

  if (!row.refreshToken || !row.tokenEndpoint || !row.clientId) {
    throw new NotConnectedError();
  }

  const token = await refreshAccessToken({
    tokenEndpoint: row.tokenEndpoint,
    clientId: row.clientId,
    clientSecret: row.clientSecret ? await decryptSecret(row.clientSecret) : undefined,
    refreshToken: await decryptSecret(row.refreshToken),
  });

  await upsertRow(userId, def, {
    accessToken: await encryptSecret(token.access_token),
    refreshToken: token.refresh_token ? await encryptSecret(token.refresh_token) : row.refreshToken,
    expiresAt: token.expires_in ? new Date(Date.now() + token.expires_in * 1000) : null,
  });

  return token.access_token;
}

class NotConnectedError extends Error {
  constructor() {
    super("Connector is not connected");
    this.name = "NotConnectedError";
  }
}

export async function probeStatus(def: ConnectorDef, userId: string): Promise<ConnectorStatus> {
  try {
    const row = await getRow(userId, def);
    if (!row?.accessToken) {
      return { state: "not_connected" };
    }
    // A stored token (with refresh) is treated as connected; the test action
    // exercises it for real.
    return { state: "connected", label: row.label ?? undefined };
  }
  catch (error) {
    return { state: "error", message: error instanceof Error ? error.message : "Unknown error" };
  }
}

export async function mintUserToken(
  def: ConnectorDef,
  userId: string,
  _installationId?: string,
): Promise<string> {
  return getValidToken(def, userId);
}

export async function revokeConnection(
  def: ConnectorDef,
  userId: string,
  _installationId?: string,
): Promise<void> {
  const db = useDb();
  await db.delete(schema.userConnections).where(rowKey(userId, def));
}

/**
 * Validate that a resume URL is a legitimate Eve connection callback on this
 * origin, so the connect flow can hand control back to the agent UI safely.
 */
export function isValidEveResumeUrl(url: string, origin: string) {
  try {
    const parsed = new URL(url);
    const expected = new URL(origin);

    if (parsed.origin !== expected.origin) {
      return false;
    }

    return /^\/eve\/v1\/connections\/[^/]+\/callback\/[^/]+$/.test(parsed.pathname);
  }
  catch {
    return false;
  }
}
