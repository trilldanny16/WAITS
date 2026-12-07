# Vercel dependency audit

Status checked: December 7, 2026

## Decision

Keep the existing Vercel project active. Do not delete, pause, or upgrade it.

The current App Store build is a native iOS shell whose primary interface is a
WebView. Unless `EXPO_PUBLIC_WAITS_WEB_URL` is replaced at build time, that
WebView loads `https://come-thru-gym-bud.vercel.app/`. Removing the project or
domain would therefore break the released app.

The connected `GYM BUD` Vercel team is currently on the Hobby tier. Vercel's
runtime-log API applied the Hobby retention limit, and the billing charge API
reported no costs for the current month. There is no migration-driven reason
to start a paid plan.

## Current Vercel dependencies

- The released native app loads the main WAITS UI from the Vercel deployment.
- Native sign-in and paywall screens link to Vercel-hosted Terms and Privacy.
- Web account deletion calls `/api/account/delete`.
- The web build still contains Stripe checkout, portal, and webhook routes.
- Adapty currently sends subscription events to the Vercel webhook route.

## Supabase shadow replacements

The following Supabase Edge Functions are deployed but are not connected to
production traffic:

- `waits-legal` for Terms and Privacy
- `account-delete` for authenticated deletion
- `adapty-webhook` for verified subscription events

Keeping them unused is intentional until secrets and authenticated end-to-end
tests are complete. The current Vercel endpoints remain authoritative.

## Safe cutover order

1. Configure a new Adapty webhook secret in Supabase and run sandbox events.
2. Verify entitlement updates, retries, duplicate delivery, and rejection of
   invalid events.
3. Update a new native build to use Supabase legal and account endpoints.
4. Decide where the WebView application will be hosted. Supabase Edge
   Functions replace APIs; they do not by themselves replace Next.js hosting.
5. Release and verify the new native build before changing the Vercel domain.
6. Observe production after cutover, then request explicit approval before any
   Vercel cancellation, pause, or deletion.

## Current safety boundary

- No production URL has been changed.
- No billing or plan setting has been changed.
- No Adapty destination has been changed.
- No App Store build has been changed.
- `main` has not been modified or merged.
