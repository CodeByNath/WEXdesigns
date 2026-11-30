/** Presentation input, composed from the existing section inputs. Hosts resolve records;
 * WEX renders them. Missing live records never inherit preview content.
 * @typedef {{
 * summary: import('./admin-station-product-summary.js').ProductSummary,
 * pricing: import('./admin-station-product-pricing.js').ProductPricing,
 * description: import('./admin-station-product-description.js').ProductDescription,
 * media: import('./admin-station-product-media.js').ProductMedia,
 * snapshot: import('./admin-station-product-snapshot.js').ProductSnapshot,
 * meeting: import('./admin-station-product-meeting.js').ProductMeeting,
 * itinerary: import('./admin-station-product-itinerary.js').ProductItinerary,
 * info: import('./admin-station-product-info.js').ProductInfo,
 * keywords: import('./admin-station-product-keywords.js').ProductKeywords,
 * booking: import('./admin-station-product-faq-booking.js').ProductFaqBooking,
 * }} ProductRecord
 */

/** A fresh product has all eleven section shapes and no sample values.
 * @returns {ProductRecord} */
export function createEmptyProduct() {
  return {
    summary: { id: '', productCode: '', name: '', marketingTitle: '', tagline: '', imageUrl: '', category: '',
      labels: [], ratings: '', reviews: 0, price: '', duration: '', language: '', isCombo: false, comboNames: [] },
    pricing: { currency: { mode: 'list', value: 'AUD' }, priceFrom: '', prices: [], badges: [] },
    description: { description: '', highlights: [] },
    media: { videoUrl: '', hero: { src: '', alt: '' }, gallery: [] },
    snapshot: { duration: '', walking: '', departureTime: '', returnTime: '', fitness: '', groupSize: '', minAge: '',
      pickup: '', operatedBy: '', languages: [] },
    meeting: { points: [] }, itinerary: { steps: [] },
    info: { included: [], notIncluded: [], bring: [], details: [] },
    keywords: { activityTypes: [], audienceLevels: [], experienceGroups: [] },
    booking: { faqs: [], reviews: '', bookingSystem: '', primaryCode: '', altCode: '', destinations: [] },
  };
}

/** Resolve only this list item's supplied data. An absent detail record uses empty
 * sections and the item's identity; it never pulls details from another service.
 * @param {import('./admin-station-services.js').ServiceListItem} service
 * @returns {ProductRecord} */
export function productForService(service) {
  if (service.product) return structuredClone(service.product);
  const record = createEmptyProduct();
  Object.assign(record.summary, { id: service.id, name: service.name, marketingTitle: service.name,
    category: service.category, imageUrl: service.imageUrl });
  record.pricing.currency = { mode: 'list', value: 'AUD' };
  record.pricing.priceFrom = String(service.value);
  return record;
}
