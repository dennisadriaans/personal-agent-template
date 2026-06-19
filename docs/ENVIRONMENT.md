# Environment Variables

> Back to [README](../README.md) | See also: [Architecture](./ARCHITECTURE.md), [Customization](./CUSTOMIZATION.md)

Copy the example file and fill in the values:

```bash
cp .env.example .env
```

## Quick start (minimum required)

| Variable | How to get it |
|----------|---------------|
| `BETTER_AUTH_SECRET` | Run `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally, or your production URL |
| `INTERNAL_API_SECRET` | Run `openssl rand -base64 32` (must match on web + eve services) |
| `CONNECTION_ENC_KEY` | Run `openssl rand -base64 32` (encrypts stored connector tokens) |
| `ANTHROPIC_API_KEY` *(or `GOOGLE_GENERATIVE_AI_API_KEY`)* | Provider API key for the model |

The app runs as **two services** — the Nuxt web app and the Eve agent runtime — wired by env (see [Architecture](./ARCHITECTURE.md)). Set the shared secrets on both.

### `NUXT_PUBLIC_SITE_URL` (optional)

Canonical URL for SEO — used for Open Graph images, Twitter cards, and canonical links. Set to your production URL. Falls back to the request origin when unset.

## Authentication

### `BETTER_AUTH_SECRET` (required)

Random secret used by [Better Auth](https://www.better-auth.com/docs/installation#set-environment-variables) to sign sessions and tokens.

```bash
openssl rand -base64 32
```

### `BETTER_AUTH_URL` (required)

Public URL of the Nuxt app. Used for auth callbacks and as the base URL for agent → Nuxt internal API calls.

| Environment | Value |
|-------------|-------|
| Local | `http://localhost:3000` |
| Production | `https://your-domain.example.com` |

## Internal API

### `INTERNAL_API_SECRET` (required)

Shared bearer token between the Eve agent service and the Nuxt internal API (`/api/internal/*`).

Used for:

- Memory read/write from the agent
- Slack account linking
- Sendblue / iMessage phone linking lookup

**Must be identical** on both services (`web` and `eve`). If missing or mismatched, memory injection, session validation, Slack linking, and iMessage auth will fail silently or return 401.

## Sendblue (iMessage, optional)

Reach the agent over iMessage via [Sendblue](https://chat-sdk.dev/adapters/vendor-official/sendblue). Set these on the **eve** service (and `BETTER_AUTH_URL` on both services so the agent can resolve phone links):

| Variable | Required | Description |
|----------|----------|-------------|
| `SENDBLUE_API_KEY` | Yes | API key ID from the [Sendblue dashboard](https://dashboard.sendblue.com) |
| `SENDBLUE_API_SECRET` | Yes | API secret key |
| `SENDBLUE_FROM_NUMBER` | Yes | Your Sendblue line in E.164 format (e.g. `+15551234567`) |
| `SENDBLUE_WEBHOOK_SECRET` | Recommended | Shared secret verified via the `sb-signing-secret` header |
| `SENDBLUE_STATUS_CALLBACK_URL` | No | Delivery status callbacks for outbound messages |
| `SENDBLUE_ALLOWED_SERVICES` | No | Comma-separated list; defaults to `iMessage` only. Use `iMessage,SMS,RCS` to accept all |

Setup:

1. Create a Sendblue account and note your API credentials and assigned number (`sendblue show-keys`, `sendblue lines`).
2. Set the env vars above on the **eve** service.
3. Configure the Sendblue **receive webhook** to:

   `https://<your-domain>/_eve_internal/eve/eve/v1/sendblue/webhook`

4. Users add their personal phone number (E.164) in **Settings → Profile** before messaging the Sendblue number.

See [Customization](./CUSTOMIZATION.md#sendblue-imessage) for the full linking flow.

## AI model (required)

The model calls a provider directly — no gateway. Set the key for your provider and (optionally) pick the model with `AGENT_MODEL` (`provider:model-id`):

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) API key |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google (Gemini) API key |
| `AGENT_MODEL` | `anthropic:claude-sonnet-4.6` (default) or `google:gemini-2.5-pro` |

Selection logic lives in [`agent/lib/model.ts`](../agent/lib/model.ts); the agent wires it in [`agent/agent.ts`](../agent/agent.ts).

## Database

| Target | Mechanism |
|--------|-----------|
| Cloudflare | D1 binding named `DB` (see [`wrangler.jsonc`](../wrangler.jsonc)) |
| Node self-host / local | libSQL — `LIBSQL_URL` (defaults to `file:.data/db/sqlite.db`), optional `LIBSQL_AUTH_TOKEN` |

One seam ([`server/utils/db.ts`](../server/utils/db.ts)) picks D1 when the binding is present, libSQL otherwise. Migrations are shared (SQLite dialect):

```bash
pnpm db:generate        # write migration SQL from the schema
pnpm db:migrate:local   # apply to libSQL (Node / dev)
pnpm db:migrate:d1      # apply to Cloudflare D1 (wrangler)
```

## Connectors / Integrations (optional)

Integrations (e.g. Linear) use self-managed OAuth 2.1 (dynamic client registration + PKCE) — no external broker. Tokens are stored encrypted with `CONNECTION_ENC_KEY`. Connect from **Settings → Integrations** in the app; the OAuth callback is `/api/integrations/<id>/callback`.

## Slack (optional)

Create a Slack app, install it to your workspace, and set:

| Variable | Description |
|----------|-------------|
| `SLACK_BOT_TOKEN` | Bot token for outbound Web API calls |
| `SLACK_SIGNING_SECRET` | Verifies inbound webhook requests |

## Deploy target

| Variable | Description |
|----------|-------------|
| `NITRO_PRESET` | `node-server` (self-host, default) or `cloudflare_module` (CF Workers) |
| `EVE_NUXT_PRODUCTION_ORIGIN` | Eve runtime origin the Nuxt app proxies to. **Read at build time** — set before `pnpm build` |

## Local-only files

These paths are gitignored and should never be committed:

| Path | Purpose |
|------|---------|
| `.env` | Local secrets |
| `.data/` | Local libSQL SQLite database |
| `.eve/` | Eve dev cache |
| `.output/`, `.nitro/` | Build output |

Reset the local database:

```bash
rm -rf .data/db && pnpm db:migrate:local
```

### Eve dev timeout

If `pnpm dev` fails with `Timed out waiting for Eve to print its server URL`, clear stale Eve artifacts and retry:

```bash
rm -rf .eve node_modules/.cache/eve
pnpm dev
```
