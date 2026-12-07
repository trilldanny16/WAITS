import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.112.1'

import { CORS_HEADERS, json, methodNotAllowed } from '../_shared/http.ts'

const BUCKETS = ['profile-media', 'chat-media'] as const
const PAGE_SIZE = 100

function configured(name: string) {
  const value = Deno.env.get(name)?.trim()
  if (!value) throw new Error(`${name} is not configured`)
  return value
}

function bearerToken(request: Request) {
  const match = request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)
  return match?.[1] ?? null
}

async function removeUserTree(admin: SupabaseClient, bucket: string, userId: string) {
  const pending = [userId]

  while (pending.length > 0) {
    const prefix = pending.pop()!

    while (true) {
      // Always restart at offset zero because successful deletions compact the
      // remaining page. Advancing the offset would skip objects.
      const { data, error } = await admin.storage.from(bucket).list(prefix, {
        limit: PAGE_SIZE,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' },
      })
      if (error) {
        if (error.message.toLowerCase().includes('not found')) break
        throw error
      }
      if (!data?.length) break

      const files: string[] = []
      for (const item of data) {
        const path = `${prefix}/${item.name}`
        if (item.id) files.push(path)
        else pending.push(path)
      }

      if (files.length > 0) {
        const { error: removeError } = await admin.storage.from(bucket).remove(files)
        if (removeError) throw removeError
      }

      // A page containing only folders will never shrink through file removal.
      if (files.length === 0) break
    }
  }
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })
  if (request.method !== 'POST') return methodNotAllowed('POST, OPTIONS', CORS_HEADERS)

  const token = bearerToken(request)
  if (!token) return json({ error: 'Unauthorized' }, 401, CORS_HEADERS)

  try {
    const admin = createClient(
      configured('SUPABASE_URL'),
      configured('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    const { data: { user }, error: userError } = await admin.auth.getUser(token)
    if (userError || !user) return json({ error: 'Unauthorized' }, 401, CORS_HEADERS)

    await Promise.all(BUCKETS.map((bucket) => removeUserTree(admin, bucket, user.id)))

    // Revoke refresh tokens before deletion. Existing short-lived access tokens
    // may remain cryptographically valid until expiry, so every privileged
    // operation must still resolve the current Auth user server-side.
    const { error: signOutError } = await admin.auth.admin.signOut(token, 'global')
    if (signOutError) throw signOutError

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id)
    if (deleteError) throw deleteError

    return json({ deleted: true }, 200, CORS_HEADERS)
  } catch (error) {
    console.error('Account deletion failed', error instanceof Error ? error.message : 'unknown error')
    return json({ error: 'Account deletion could not be completed.' }, 500, CORS_HEADERS)
  }
})
