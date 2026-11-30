import { productSummaryFixture } from './admin-station-product-summary.js';
import { productPricingFixture } from './admin-station-product-pricing.js';
import { productDescriptionFixture } from './admin-station-product-description.js';
import { productMediaFixture } from './admin-station-product-media.js';
import { productSnapshotFixture } from './admin-station-product-snapshot.js';
import { productMeetingFixture } from './admin-station-product-meeting.js';
import { productItineraryFixture } from './admin-station-product-itinerary.js';
import { productInfoFixture } from './admin-station-product-info.js';
import { productKeywordsFixture } from './admin-station-product-keywords.js';
import { faqBookingFixture } from './admin-station-product-faq-booking.js';
import { allServicesPreviewSnapshot } from './admin-station-services-preview.js';

/** The previously filled drawer remains the first preview list item's record.
 * Other preview items retain their own list identity and price, with empty details.
 * This snapshot is used only when the host supplies no services snapshot.
 * @type {import('./admin-station-services.js').ServiceStationSnapshot} */
export const productPreviewSnapshot = {
  ...allServicesPreviewSnapshot,
  services: allServicesPreviewSnapshot.services.map((service, index) => index ? service : ({
    ...service,
    product: { summary: productSummaryFixture, pricing: productPricingFixture, description: productDescriptionFixture,
      media: productMediaFixture, snapshot: productSnapshotFixture, meeting: productMeetingFixture,
      itinerary: productItineraryFixture, info: productInfoFixture, keywords: productKeywordsFixture, booking: faqBookingFixture },
  })),
};
