const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type AdaptyEventResult =
  | {
      kind: 'entitlement'
      userId: string
      profileId: string
      eventId: string
      isActive: boolean
    }
  | { kind: 'verification' | 'ignored' | 'invalid' }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Accept only authoritative access-level events. A renewal cancellation is
 * not an expiry and must never revoke access by itself.
 */
export function parseAdaptyEvent(value: unknown, accessLevelId: string): AdaptyEventResult {
  if (!isRecord(value)) return { kind: 'invalid' }
  if (Object.keys(value).length === 0) return { kind: 'verification' }
  if (value.event_type !== 'access_level_updated') return { kind: 'ignored' }

  const properties = value.event_properties
  if (!isRecord(properties)) return { kind: 'invalid' }
  if (properties.access_level_id !== accessLevelId) return { kind: 'ignored' }

  const userId = value.customer_user_id
  const profileId = value.profile_id
  const eventId = properties.profile_event_id
  const isActive = properties.is_active

  if (
    typeof userId !== 'string'
    || !UUID_PATTERN.test(userId)
    || typeof profileId !== 'string'
    || !UUID_PATTERN.test(profileId)
    || typeof eventId !== 'string'
    || !UUID_PATTERN.test(eventId)
    || typeof isActive !== 'boolean'
  ) {
    return { kind: 'invalid' }
  }

  return { kind: 'entitlement', userId, profileId, eventId, isActive }
}
