export type GymSuggestion = {
  name: string
  address: string
  city: string
  source: 'verified' | 'openstreetmap'
}

// Confirmed on the gym operator's site; the upstream map may not index new gyms yet.
// https://www.eosfitness.com/gym/boynton-beach-n-congress-ave-e-gateway-blvd
const boyntonEos: GymSuggestion = {
  name: 'EōS Fitness',
  address: '1775 N Congress Ave Suite B, Boynton Beach, FL 33426',
  city: 'Boynton Beach',
  source: 'verified',
}

export function normalizePlace(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/(?<=\p{L})['’](?=\p{L})/gu, '')
    .replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/\b(north|south|east|west)\b/g, (word) => word[0])
    .replace(/\bavenue\b/g, 'ave').replace(/\bstreet\b/g, 'st')
    .replace(/\bboulevard\b/g, 'blvd').replace(/\broad\b/g, 'rd')
    .replace(/\bflorida\b/g, 'fl')
}

export function verifiedGymMatches(query: string): GymSuggestion[] {
  const normalized = normalizePlace(query)
  const known = normalizePlace(`${boyntonEos.name} ${boyntonEos.address}`)
  const words = normalized.split(' ')
  if (normalized.length < 3 || !words.every((word, i) =>
    known.split(' ').some((part) => part === word ||
      (i === words.length - 1 && word.length >= 2 && part.startsWith(word) &&
        (!/^\d/.test(word) || word.length >= 3))))) return []
  return [boyntonEos]
}

type PhotonProperties = {
  name?: string
  housenumber?: string
  street?: string
  city?: string
  district?: string
  state?: string
  postcode?: string
  countrycode?: string
  osm_key?: string
  osm_value?: string
}

export function mapPlaces(payload: unknown, query: string, mode: 'name' | 'address'): GymSuggestion[] {
  const features = (payload as { features?: unknown } | null)?.features
  if (!Array.isArray(features)) return []
  const normalized = normalizePlace(query)
  const houseNumber = normalized.match(/^\d+[a-z]?\b/)?.[0]
  const seen = new Set(verifiedGymMatches(query).map((gym) =>
    normalizePlace(gym.address).replace(/ suite [a-z0-9]+ /, ' ')))
  return features.flatMap((feature): GymSuggestion[] => {
    const p: PhotonProperties | undefined = feature?.properties
    if (!p || p.countrycode?.toUpperCase() !== 'US' || !p.housenumber ||
      !p.street || !(p.city || p.district) || !p.state) return []
    if (houseNumber && normalizePlace(p.housenumber) !== houseNumber) return []
    const gymLike = /^(fitness_centre|fitness_center|gym|sports_centre)$/.test(p.osm_value ?? '') ||
      /\b(gym|fitness|ymca|crossfit|pilates)\b/i.test(p.name ?? '')
    if (mode === 'name' && (!p.name || !gymLike)) return []
    const city = p.city || p.district || ''
    const address = `${p.housenumber} ${p.street}, ${city}, ${p.state}${p.postcode ? ' ' + p.postcode : ''}`
    if (houseNumber) {
      // Reject a fuzzy match on the wrong street when a street is supplied.
      const streetToken = normalized.split(' ').slice(1).find((word) => word.length >= 3)
      if (streetToken && !normalizePlace(p.street).split(' ').some((word) => word.startsWith(streetToken))) return []
    }
    const key = normalizePlace(address)
    if (seen.has(key)) return []
    seen.add(key)
    return [{ name: gymLike ? p.name ?? '' : '', address, city, source: 'openstreetmap' }]
  }).slice(0, 6)
}
