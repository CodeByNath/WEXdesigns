import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { WexTemplateConditionsSchema, WexTemplateOverviewSchema, WexTemplatePlacesSchema } from '@weerax/schemas';
import { setTemplateAdapter } from '../src/admin-station-template-configuration.js';
import { createTemplateConditions } from '../src/admin-station-template-conditions.js';
import { createTemplateLibrary } from '../src/admin-station-template-library.js';
import { createTestTemplateAdapter } from '../studio-host/template-test-adapter.js';
import { createKitTemplateAdapter } from '../studio-workspace/kit-adapters.js';
import { createKitFiles } from '../studio-workspace/kit-files.mjs';
import { kitPlugin } from '../studio-workspace/kit-plugin.mjs';

const OTHER = 'header-el-bbbbbbbbbbbbbbbb';
const site = { use: 'include', where: 'site' };
const page = (id, name, use = 'include') => ({ use, where: 'singular', type: 'page', item: { id, name } });
const record = (conditions, template = 'header') => ({ schema: 'wex-template-conditions@1', template, conditions });
const template = (id = 'header') => ({
  schema: 'wex-template-configuration@2', id, kind: 'header', roots: [{ id: 'el-aaaaaaaaaaaaaaaa', type: 'div', settings: {}, children: [] }],
});
const storage = () => {
  const held = new Map();
  return { getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } };
};
const shellWith = (adapter) => { const shell = {}; setTemplateAdapter(shell, adapter); return shell; };

test('a record has each place once, and nothing but known fields', () => {
  const valid = (conditions) => WexTemplateConditionsSchema.safeParse(record(conditions)).success;
  assert.equal(valid([]), true);
  assert.equal(valid([site, page('4', 'Dive courses', 'exclude'), { use: 'include', where: 'archive', type: 'all' }]), true);
  assert.equal(valid([site, { ...site, use: 'exclude' }]), false);
  // The same page under another name is the same page; every page is another place than one page.
  assert.equal(valid([page('4', 'Dive courses'), page('4', 'Courses')]), false);
  assert.equal(valid([page('4', 'Dive courses'), { use: 'include', where: 'singular', type: 'page' }]), true);
  for (const wrong of [{ ...site, type: 'page' }, { use: 'include', where: 'singular' }, { ...site, use: 'maybe' }, { use: 'include', where: 'archive', type: 'a b' }, { ...page('', 'x') }]) assert.equal(valid([wrong]), false);
  assert.equal(valid(Array.from({ length: 51 }, (_, at) => page(String(at), 'x'))), false);
});

test('only a Header and a Footer have conditions, and only where the host keeps them', async () => {
  const conditions = createTemplateConditions(shellWith(createTestTemplateAdapter(storage())));
  assert.deepEqual(['header', 'footer', 'page', 'component'].map(conditions.has), [true, true, false, false]);
  const { conditions: _none, ...old } = createTestTemplateAdapter(storage());
  const without = createTemplateConditions(shellWith(old));
  assert.equal(without.has('header'), false);
  assert.equal(await without.load(), false);
  assert.equal(await without.save('header', [site]), false);
});

test('nothing stored is not set and starts with the entire site; what is saved is there for the next Studio', async () => {
  const adapter = createTestTemplateAdapter(storage());
  const conditions = createTemplateConditions(shellWith(adapter));
  let told = 0;
  conditions.onChange(() => { told += 1; });
  // Before what is stored was read, nothing is written over it.
  assert.equal(await conditions.save('header', [site]), false);
  assert.equal(await conditions.load(), true);
  assert.equal(conditions.isSet('header'), false);
  assert.equal(conditions.text('header'), 'Not set');
  assert.deepEqual(conditions.of('header'), [site]);
  const chosen = [page('5', 'Dive sites'), { use: 'include', where: 'singular', type: 'post-in-category', item: { id: '2', name: 'Trips' } }, { use: 'exclude', where: 'archive', type: 'search' }];
  assert.equal(await conditions.save('header', chosen), true);
  assert.equal(told, 2);
  const again = createTemplateConditions(shellWith(adapter));
  await again.load();
  assert.equal(again.isSet('header'), true);
  assert.deepEqual(again.of('header'), chosen);
  assert.equal(again.text('header'), 'Pages: Dive sites, In Category: Trips, except Search results');
  await again.save('header', []);
  assert.equal(again.text('header'), 'None');
  assert.equal(again.isSet('header'), true);
});

test('another template in the very same place is found; an excluded one is not', async () => {
  const conditions = createTemplateConditions(shellWith(createTestTemplateAdapter(storage())));
  await conditions.load();
  await conditions.save(OTHER, [site, page('4', 'Dive courses', 'exclude')]);
  assert.equal(conditions.sharedWith(site, [OTHER]), OTHER);
  assert.equal(conditions.sharedWith(page('4', 'Dive courses'), [OTHER]), undefined);
  assert.equal(conditions.sharedWith({ ...site, use: 'exclude' }, [OTHER]), undefined);
});

test('a host that fails, or answers something else, is never written over, and is asked again', async () => {
  const adapter = createTestTemplateAdapter(storage());
  let broken = true;
  const flaky = { ...adapter, conditions: { ...adapter.conditions, list: async () => (broken ? [{ template: 'header' }] : adapter.conditions.list()) } };
  const conditions = createTemplateConditions(shellWith(flaky));
  assert.equal(await conditions.load(), false);
  assert.equal(await conditions.save('header', [site]), false);
  broken = false;
  assert.equal(await conditions.load(), true);
  assert.equal(await conditions.save('header', [site]), true);
  const failing = createTemplateConditions(shellWith(createTestTemplateAdapter(storage(), { fail: true })));
  await failing.load();
  assert.equal(await failing.save('header', [site]), false);
  assert.equal(failing.isSet('header'), false);
});

test('a search gives at most twenty, and null when the host cannot answer', async () => {
  const adapter = createTestTemplateAdapter(storage());
  const searching = (search) => createTemplateConditions(shellWith({ ...adapter, conditions: { ...adapter.conditions, search } }));
  assert.deepEqual((await createTemplateConditions(shellWith(adapter)).search('page', 'DIVE')).map(({ name }) => name), ['Dive courses', 'Dive sites']);
  assert.equal((await searching(async () => Array.from({ length: 30 }, (_, at) => ({ id: String(at), name: 'Page' }))).search('page', 'p')).length, 20);
  assert.equal(await searching(async () => { throw new Error('no'); }).search('page', 'p'), null);
  assert.equal(await searching(async () => [{ id: 4 }]).search('page', 'p'), null);
});

test('the list tells what is published only where the host does', async () => {
  const adapter = createTestTemplateAdapter(storage());
  await adapter.save(template());
  const library = createTemplateLibrary(shellWith(adapter), [], {});
  assert.equal(library.facts('header'), null);
  await library.load();
  await new Promise((done) => { setTimeout(done, 5); });
  assert.equal(library.facts('header').published, false);
  await adapter.publish(template());
  library.keep(template());
  await new Promise((done) => { setTimeout(done, 5); });
  assert.equal(library.facts('header').published, true);
  assert.deepEqual(library.facts(OTHER), { id: OTHER, published: false });
  assert.equal(WexTemplateOverviewSchema.safeParse(await adapter.overview()).success, true);
  assert.equal(WexTemplatePlacesSchema.safeParse(await adapter.conditions.places()).success, true);
});

test('the kit offers categories, tags, authors and children, and each code once', async () => {
  const places = WexTemplatePlacesSchema.parse(await createKitTemplateAdapter(async () => new Response('[]')).conditions.places());
  const codes = (where) => places[where].flatMap(({ types }) => types.map(({ code }) => code));
  assert.deepEqual(codes('archive'), ['all', 'author', 'date', 'search', 'post', 'category', 'category-child', 'category-any-child', 'tag']);
  assert.deepEqual(codes('singular'), ['all', 'front-page', 'post', 'post-in-category', 'post-in-category-child', 'post-in-tag', 'post-by-author',
    'page', 'page-by-author', 'media', 'media-by-author', 'child', 'any-child', 'by-author', 'not-found']);
  assert.equal(createTemplateConditions(shellWith(createKitTemplateAdapter(async () => new Response('[]')))).canSearch, false);
});

test('the kit keeps where a template is shown, sends it with a published one, and drops it with the template', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'wex-kit-'));
  const folder = join(root, 'test');
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = createKitFiles(folder);
  assert.deepEqual(await files.conditions(), []);
  await files.write('header', 'published', template());
  await files.write(OTHER, 'saved', template(OTHER));
  await files.writeConditions('header', record([site]));
  await files.writeConditions(OTHER, record([site], OTHER));
  await assert.rejects(files.writeConditions('footer', record([site])), /another template/);
  await assert.rejects(files.writeConditions('../header', record([site])), /Not a template id|Not a valid record|another template/);
  assert.deepEqual((await files.overview()).map(({ id, published }) => [id, published]), [['header', true], [OTHER, false]]);
  assert.equal(WexTemplateOverviewSchema.safeParse(await files.overview()).success, true);
  const { KIT_CONDITIONS } = await import(`data:text/javascript,${encodeURIComponent(await kitPlugin(folder).load('/x/src/admin-station-template-kit.js'))}`);
  assert.deepEqual(KIT_CONDITIONS, { header: [site] });
  await files.remove('header');
  assert.deepEqual((await files.conditions()).map(({ template: id }) => id), [OTHER]);
  // What WEX sent is where a business starts, not what it has.
  const conditions = createTemplateConditions(shellWith(createTestTemplateAdapter(storage())), { header: [page('4', 'Dive courses')] });
  await conditions.load();
  assert.deepEqual(conditions.of('header'), [page('4', 'Dive courses')]);
  assert.equal(conditions.isSet('header'), false);
});
