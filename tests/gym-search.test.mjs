import assert from 'node:assert/strict'
import test from 'node:test'
import { mapPlaces, verifiedGymMatches } from '../lib/gym-search.ts'

test('the verified Boynton gym is found by name, partial street, and full address', () => {
  for (const query of ['EOS', 'EōS Fitness Boynton', '1775 North Congress', '1775 N Congress Ave, Boynton Beach FL 33426']) {
    const [gym] = verifiedGymMatches(query)
    assert.equal(gym?.name, 'EōS Fitness', query)
    assert.equal(gym?.address, '1775 N Congress Ave Suite B, Boynton Beach, FL 33426')
  }
  assert.deepEqual(verifiedGymMatches('EOS Boca Raton'), [])
  assert.deepEqual(verifiedGymMatches('1776 North Congress'), [])
})

const place = (properties) => ({ properties: {
  housenumber: '100',
  street: 'Main Street',
  city: 'Springfield',
  state: 'IL',
  countrycode: 'US',
  ...properties,
} })

test('name search keeps real gym records, not unrelated businesses or duplicates', () => {
  const gym = place({ name: 'Example Fitness', osm_value: 'fitness_centre' })
  const features = [place({ name: 'Example Café' }), gym, gym, place({ name: 'No address', housenumber: '' })]
  assert.deepEqual(mapPlaces({ features }, 'Example Fitness Springfield', 'name'), [
    { name: 'Example Fitness', address: '100 Main Street, Springfield, IL', city: 'Springfield', source: 'openstreetmap' },
  ])
})

test('address search can fill an address without guessing a gym name', () => {
  const features = [place({ name: 'Shopping plaza' }), place({ housenumber: '101' }), place({ street: 'Broadway' })]
  assert.deepEqual(mapPlaces({ features }, '100 Main', 'address'), [
    { name: '', address: '100 Main Street, Springfield, IL', city: 'Springfield', source: 'openstreetmap' },
  ])
})

test('map search excludes a duplicate of the verified Boynton gym', () => {
  const features = [place({
    housenumber: '1775', street: 'North Congress Avenue', name: 'EOS Fitness', city: 'Boynton Beach', state: 'Florida', postcode: '33426',
  })]
  assert.deepEqual(mapPlaces({ features }, '1775 North Congress', 'address'), [])
})
