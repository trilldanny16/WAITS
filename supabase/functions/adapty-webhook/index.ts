import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

import { Buffer } from 'node:buffer'
import { timingSafeEqual } from 'node:crypto'
import { createClient } from 'npm:@supabase/supabase-js@2.112.1'

import { parseAdaptyEvent } from '../_shared/adapty-event.ts'
import { json, methodNotAllowed } from '../_shared/http.ts'

const MAX_BODY_BYTES = 1024 * 1024

function configured(name: string) {
  const value = Deno.env.get(name)?.trim()
  if (!value) throw new Error(`${name} is not configured`)
  return value
}

function secretMatches(received: string | null, expected: string) {
  if (!received) return false
  const receivedBytes = Buffer.from(received)
  const expectedBytes = Buffer.from(expected)
  return receivedBytes.length === expectedBytes.length
    && timingSafeEqual(receivedBytes, expectedBytes)
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') return methodNotAllowed('POST')

  const declaredLength = Number(request.headers.get('content-length') ?? '0')
  if (!Number.isFinite(declaredLength) || declaredLength < 0 || declaredLength > MAX_BODY_BYTES) {
    return json({ error: 'Payload too large' }, 413)
  }

  const rawBody = new Uint8Array(await request.arrayBuffer())
  if (rawBody.byteLength > MAX_BODY_BYTES) return json({ error: 'Payload too large' }, 413)

  let event: unknown
  try {
    event = JSON.parse(new TextDecoder().decode(rawBody))
  } catch {
    return json({ error: 'Invalid JSON' }, 400)
  }

  // Adapty verifies a new endpoint with an empty object. This request cannot
  // mutate state and remains available before the production secret is set.
  if (typeof event === 'object' && event !== null && !Array.isArray(event) && Object.keys(event).length === 0) {
    return json({ verified: true })
  }

  let webhookSecret: string
  let accessLevelId: string
  try {
    webhookSecret = configured('ADAPTY_WEBHOOK_SECRET')
    accessLevelId = configured('ADAPTY_ACCESS_LEVEL_ID')
  } catch {
    return json({ error: 'Adapty webhook is not configured' }, 503)
  }

  if (!secretMatches(request.headers.get('authorization'), webhookSecret)) {
    return json({ error: 'Unauthorized' }, 401)
  }

  const parsed = parseAdaptyEvent(event, accessLevelId)
  if (parsed.kind === 'ignored') return json({ received: true, ignored: true })
  if (parsed.kind !== 'entitlement') return json({ error: 'Invalid entitlement event' }, 422)

  try {
    const admin = createClient(
      configured('SUPABASE_URL'),
      configured('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    const { data, error } = await admin.rpc('apply_adapty_entitlement', {
      target_user_id: parsed.userId,
      target_profile_id: parsed.profileId,
      target_access_level_id: accessLevelId,
      target_event_id: parsed.eventId,
      target_is_active: parsed.isActive,
    })
    if (error) throw error
    return json({ received: true, applied: data === true })
  } catch (error) {
    console.error('Adapty entitlement sync failed', error instanceof Error ? error.message : 'unknown error')
    return json({ error: 'Webhook handler error' }, 500)
  }
})
