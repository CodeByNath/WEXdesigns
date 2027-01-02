import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// First, as the modules of the Studio need each other.
import '../src/admin-station-shell.js';
import { productPreviewSnapshot } from '../src/admin-station-product-preview.js';
import { createEmptyProduct, productForService } from '../src/admin-station-product-record.js';
import { NO_SERVICES, servicesFromHost } from '../src/studio-host-services.js';
import { serviceRecordTestSnapshot } from '../studio-host/service-record-test-snapshot.js';

const service = { id: 'rye-1', name: 'Rye loaf', category: 'Bread', value: 9, status: 'active', imageUrl: '' };
const from = (servicesSnapshot) => servicesFromHost(() => servicesSnapshot);

test('a host that gives no services, or cannot, has an empty list and never the samples', (t) => {
  const warned = t.mock.method(console, 'warn', () => {});
  for (const nothing of [undefined, null]) assert.equal(from(nothing), NO_SERVICES);
  assert.equal(warned.mock.callCount(), 0);
  assert.equal(servicesFromHost(() => { throw new Error('The business is not there.'); }), NO_SERVICES);
  assert.match(warned.mock.calls[0].arguments.join(' '), /no services.*The business is not there/);
  assert.deepEqual(NO_SERVICES.services, []);
});

test('services in another shape are none of them shown, and the host is told', (t) => {
  const warned = t.mock.method(console, 'warn', () => {});
  const wrong = [
    'services', 7, [], [service], {}, Promise.resolve({ stationId: 'bakery', services: [service] }), { services: [service] }, { stationId: '', services: [] }, { stationId: 'bakery' }, { stationId: 'bakery', services: {} },
    ...[null, 'rye', {}, { ...service, id: '' }, { ...service, name: undefined }, { ...service, value: '9' }, { ...service, value: NaN }, { ...service, status: 'draft' }, { ...service, imageUrl: 4 }, { ...service, product: 'rye' }, { ...service, notifications: {} }]
      .map((bad) => ({ stationId: 'bakery', services: [service, bad] })),
  ];
  for (const each of wrong) assert.equal(from(each), NO_SERVICES, JSON.stringify(each));
  assert.equal(warned.mock.callCount(), wrong.length);
});

test('what a host gives in full is passed on untouched, also an empty list', () => {
  for (const whole of [{ stationId: 'bakery', services: [] }, { stationId: 'bakery', services: [service] }, serviceRecordTestSnapshot(), productPreviewSnapshot]) assert.equal(from(whole), whole);
});

test('a product that leaves something out has it empty, as the sections would show their sample', () => {
  const empty = createEmptyProduct();
  const product = { summary: { name: 'Rye loaf' }, meeting: {}, itinerary: { steps: null }, pricing: { ...empty.pricing, priceFrom: '9' }, media: 'none' };
  const given = { stationId: 'bakery', services: [service, { ...service, id: 'rye-2', imageUrl: undefined, product }] };
  const before = structuredClone(given);
  const { stationId, services: [same, whole] } = from(given);
  assert.deepEqual([stationId, same === service, whole.imageUrl], ['bakery', true, '']);
  assert.deepEqual(productForService(whole), { ...empty, summary: { ...empty.summary, name: 'Rye loaf' }, pricing: { ...empty.pricing, priceFrom: '9' } });
  assert.deepEqual(given, before);
});

test('only the pages for designing ask for the samples', async () => {
  const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
  assert.doesNotMatch(await read('../src/studio-host.js'), /[Pp]reviewSnapshot/);
  assert.match(await read('../studio-host/fixture.html'), /services !== 'none'.*productPreviewSnapshot/);
  assert.match(await read('../studio-workspace/index.html'), /servicesSnapshot: productPreviewSnapshot/);
});
