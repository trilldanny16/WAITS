import assert from 'node:assert/strict'
import test from 'node:test'

import { parseAdaptyEvent } from '../_shared/adapty-event.ts'

const userId = '11111111-1111-4111-8111-111111111111'
const profileId = '22222222-2222-4222-8222-222222222222'
const eventId = '33333333-3333-4333-8333-333333333333'

test('accepts an authoritative access-level update', () => {
  assert.deepEqual(parseAdaptyEvent({
    event_type: 'access_level_updated',
    customer_user_id: userId,
    profile_id: profileId,
    event_properties: {
      access_level_id: 'premium',
      profile_event_id: eventId,
      is_active: true,
    },
  }, 'premium'), {
    kind: 'entitlement',
    userId,
    profileId,
    eventId,
    isActive: true,
  })
})

test('accepts Adapty endpoint verification without granting access', () => {
  assert.deepEqual(parseAdaptyEvent({}, 'premium'), { kind: 'verification' })
})

test('ignores unrelated events and access levels', () => {
  assert.deepEqual(parseAdaptyEvent({ event_type: 'subscription_renewed' }, 'premium'), { kind: 'ignored' })
  assert.deepEqual(parseAdaptyEvent({
    event_type: 'access_level_updated',
    event_properties: { access_level_id: 'other' },
  }, 'premium'), { kind: 'ignored' })
})

test('rejects malformed or unbound entitlement updates', () => {
  assert.deepEqual(parseAdaptyEvent(null, 'premium'), { kind: 'invalid' })
  assert.deepEqual(parseAdaptyEvent({
    event_type: 'access_level_updated',
    customer_user_id: 'not-a-user-id',
    profile_id: profileId,
    event_properties: {
      access_level_id: 'premium',
      profile_event_id: eventId,
      is_active: true,
    },
  }, 'premium'), { kind: 'invalid' })
})
