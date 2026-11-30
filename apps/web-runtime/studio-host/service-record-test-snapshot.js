import { createEmptyProduct } from '../src/admin-station-product-record.js';

/** Fixture-only replacement feed: intentionally contains none of the local preview records.
 * Exercises the same host option that an adopter supplies after resolving live data. */
export function serviceRecordTestSnapshot() {
  const product = createEmptyProduct();
  Object.assign(product.summary, { id: 'host-service-42', name: 'Host supplied course', marketingTitle: 'Host course title',
    tagline: 'Host course tagline', duration: 'Host duration', language: 'Host language', category: 'Host category', ratings: '5', reviews: 7 });
  product.pricing.priceFrom = '321';
  product.description = { description: 'Host description', highlights: ['Host highlight'] };
  product.snapshot.duration = 'Host snapshot duration';
  product.meeting = { isCombo: true, points: [], groups: [
    { label: 'Host activity A', points: [{ time: '08:00', label: 'Host pickup A1', address: 'Host address A1', mapUrl: '' },
      { time: '08:15', label: 'Host pickup A2', address: 'Host address A2', mapUrl: '' }] },
    { label: 'Host activity B', points: [{ time: '09:00', label: 'Host pickup B', address: 'Host address B', mapUrl: '' }] },
  ] };
  product.itinerary.steps = [{ number: 1, title: 'Host itinerary title', description: 'Host itinerary description' }];
  product.info.included = ['Host inclusion'];
  product.keywords.activityTypes = ['Host activity'];
  product.booking = { faqs: [{ question: 'Host question?', answer: 'Host answer.' }], reviews: 'Host reviews',
    bookingSystem: 'Host booking', primaryCode: 'HOST42', altCode: '', destinations: ['Host destination'] };
  return { stationId: 'host-test-station', services: [{ id: 'host-service-42', name: 'Host supplied course', category: 'Host category',
    value: 321, status: /** @type {const} */ ('disabled'), imageUrl: '', product }] };
}
