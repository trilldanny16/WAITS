import { mapPlaces } from '@/lib/gym-search'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const query = (params.get('q') ?? '').trim().replace(/\s+/g, ' ')
  const mode = params.get('mode') === 'address' ? 'address' : 'name'
  if (query.length < 4 || query.length > 120) return Response.json({ results: [] })
  try {
    // Override for a dedicated Photon instance if traffic outgrows the public demo.
    const url = new URL(process.env.PHOTON_SEARCH_URL || 'https://photon.komoot.io/api/')
    url.searchParams.set('q', query)
    url.searchParams.set('limit', '12')
    url.searchParams.set('countrycode', 'US')
    url.searchParams.set('lang', 'en')
    const response = await fetch(url, { signal: AbortSignal.timeout(4000), next: { revalidate: 3600 } })
    if (!response.ok) throw new Error('Place search unavailable')
    return Response.json({ results: mapPlaces(await response.json(), query, mode) })
  } catch {
    return Response.json({ results: [], unavailable: true }, { status: 503 })
  }
}
