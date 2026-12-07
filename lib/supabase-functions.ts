const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '')

function functionUrl(path: string, fallback: string) {
  return supabaseUrl ? `${supabaseUrl}/functions/v1/${path}` : fallback
}

export const WAITS_LEGAL_URLS = {
  privacy: functionUrl('waits-legal/privacy', '/privacy'),
  terms: functionUrl('waits-legal/terms', '/terms'),
} as const
