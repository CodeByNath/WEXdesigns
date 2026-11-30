import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyProduct, productForService } from '../src/admin-station-product-record.js';
import { serviceRecordTestSnapshot } from '../studio-host/service-record-test-snapshot.js';

const item = { id: 'one', name: 'One', category: 'Course', value: 100, status: 'active', imageUrl: '' };

test('fresh products have every section and independent empty collections', () => {
  const first = createEmptyProduct();
  const second = createEmptyProduct();
  assert.equal(Object.keys(first).length, 10); // FAQs and Booking share the existing content input.
  assert.equal(first.summary.name, '');
  assert.equal(first.summary.id, '');
  assert.equal(first.booking.primaryCode, '');
  assert.deepEqual(first.booking.faqs, []);
  assert.deepEqual(first.meeting.points, []);
  assert.deepEqual(first.itinerary.steps, []);
  assert.deepEqual(first.pricing.prices, []);
  first.description.highlights.push('Draft only');
  assert.deepEqual(second.description.highlights, []);
});

test('a list item without details uses its own identity and empty sections', () => {
  const record = productForService(item);
  assert.equal(record.summary.id, 'one');
  assert.equal(record.summary.name, 'One');
  assert.equal(record.pricing.priceFrom, '100');
  assert.equal(record.booking.primaryCode, '');
  assert.equal(record.description.description, '');
  assert.deepEqual(record.booking.faqs, []);
  assert.deepEqual(record.info.details, []);
  assert.equal(record.summary.isCombo, false);
});

test('a host record replaces every sample section and stays unchanged by editor copies', () => {
  const snapshot = serviceRecordTestSnapshot();
  const service = snapshot.services[0];
  const record = productForService(service);
  assert.deepEqual(record, service.product);
  assert.equal(record.booking.primaryCode, 'HOST42');
  assert.equal(record.description.description, 'Host description');
  assert.equal(record.meeting.groups[0].points.length, 2);
  assert.equal(record.meeting.groups[1].points[0].label, 'Host pickup B');
  record.booking.faqs[0].answer = 'Edited';
  record.meeting.groups[0].points.pop();
  assert.equal(service.product.booking.faqs[0].answer, 'Host answer.');
  assert.equal(service.product.meeting.groups[0].points.length, 2);
  assert.equal(productForService(service).booking.faqs[0].answer, 'Host answer.');
});
