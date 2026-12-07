# WAITS Supabase Edge Functions

These functions are the parallel replacement path for the Vercel-hosted WAITS
backend. Deploying them does **not** switch production traffic. Keep Vercel live
until the App Store build and all external webhooks use the Supabase URLs.

## Functions

- `adapty-webhook` — public webhook (`verify_jwt = false`) with its own
  authorization secret, strict payload validation, and idempotent database RPC.
- `account-delete` — authenticated endpoint (`verify_jwt = true`) that removes
  user-owned media, revokes refresh sessions, and deletes the Auth user.
- `waits-legal` — public Terms and Privacy pages (`verify_jwt = false`) at
  `/functions/v1/waits-legal/terms` and `/functions/v1/waits-legal/privacy`.

## Required secrets

Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge
Functions. Before sending Adapty traffic to the new webhook, also configure:

- `ADAPTY_WEBHOOK_SECRET`
- `ADAPTY_ACCESS_LEVEL_ID`

Copy the existing production values through the provider dashboards. Never put
secret values in this repository, app code, logs, screenshots, or chat.

## Cutover order

1. Deploy all functions without changing Vercel or Adapty.
2. Verify the legal pages and unauthenticated rejection behavior.
3. Configure the Adapty secrets and verify the new endpoint.
4. Send controlled sandbox events and confirm idempotent entitlement updates.
5. Update the native app's legal and account-deletion URLs in a new build.
6. Release and verify the new App Store build.
7. Switch Adapty to the Supabase webhook and monitor logs.
8. Keep Vercel through the rollback window; cancel only after explicit approval.
