import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { websiteScript } from '../scripts/website-script.mjs';

import { WEX_WEBSITE_BOX_TAGS, WexWebsitePartSchema, WexWebsiteReleaseSchema } from '@weerax/schemas';
import { fixturesText } from '../scripts/generate-website-fixtures.mjs';
import { createFoundationProfileStore, settingsKey } from '../src/admin-station-foundation-profile.js';
import { applyTemplate, createTemplateStore } from '../src/admin-station-template-configuration.js';
import { createTemplateWrapper } from '../src/admin-station-template-elements.js';
import { elementRegistration } from '../src/admin-station-element-registration.js';
import { foundationForWebsite, recordDigest, templateForWebsite } from '../src/website/website-version.js';
import { writeWebsiteFoundation, writeWebsitePart } from '../src/website/write-website.js';
import { createTestFoundationProfileAdapter, publishedTestFoundation } from '../studio-host/foundation-profile-test-adapter.js';
import { businessFoundationTestSnapshot, headerTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';
import { createTestTemplateAdapter, publishedTestPart } from '../studio-host/template-test-adapter.js';
import { checkWebsiteVersion } from '../studio-host/website-version-test-check.js';
import { document, element } from './template-test-dom.mjs';
import { fileURLToPath } from 'node:url';
import { kitTemplates, kitVersions } from '../studio-workspace/kit-plugin.mjs';
import { readKitRelease } from '../studio-workspace/kit-release.mjs';

const text = await readFile(new URL('../../../docs/integration/website-version-fixtures.json', import.meta.url), 'utf8');
const fixtures = JSON.parse(text);
const css = await readFile(new URL('../src/website/wex-website.generated.css', import.meta.url), 'utf8');

function storage() {
  const held = new Map();
  return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } };
}
function open(adapter) {
  const editor = element({ 'data-admin-template-editor': '', 'data-template-id': 'header', 'data-template-kind': 'header' });
  editor.append(createTemplateWrapper(document, 'Header'));
  return { editor, store: createTemplateStore(editor, adapter) };
}
/** The test Header with another padding. @param {string} padding */
function header(padding) {
  const template = headerTemplateTestSnapshot();
  template.roots[0].settings.desktop = { ...template.roots[0].settings.desktop, padding };
  return template;
}
const pair = async (template) => { const made = await templateForWebsite(template); return [template, made]; };

test('the cases given to the host are what WEX makes now', async () => assert.equal(text, await fixturesText()));

test('every good case is accepted and written as stated, and every bad one refused', async () => {
  for (const { name, record, version, html, css: own } of fixtures.parts) assert.deepEqual(writeWebsitePart(await checkWebsiteVersion('part', record, version)), { html, css: own }, name);
  for (const { name, record, version, css: own } of fixtures.foundations) assert.equal(writeWebsiteFoundation(await checkWebsiteVersion('foundation', record, version)), own, name);
  for (const { name, kind, record, version } of fixtures.refused) await assert.rejects(checkWebsiteVersion(kind, record, version), name);
  assert.equal(await recordDigest(fixtures.record.text), fixtures.record.digest);
});

test('a part is refused past its limits, without going through it one inside another', () => {
  const base = JSON.parse(fixtures.parts[0].version);
  const part = (root) => ({ ...base, values: [], root });
  const box = (children) => ({ tag: 'div', attributes: { 'data-wex-element': true }, children });
  const deep = (levels) => { let node = box([]); for (let at = 1; at < levels; at += 1) node = box([node]); return part(node); };
  const wide = (nodes) => part(box(Array.from({ length: nodes - 1 }, () => box([]))));
  const { depth, nodes } = fixtures.limits;
  assert.equal(WexWebsitePartSchema.safeParse(deep(depth)).success, true);
  assert.equal(WexWebsitePartSchema.safeParse(deep(depth + 1)).success, false);
  assert.equal(WexWebsitePartSchema.safeParse(deep(100_000)).success, false);
  assert.equal(WexWebsitePartSchema.safeParse(wide(nodes)).success, true);
  assert.equal(WexWebsitePartSchema.safeParse(wide(nodes + 1)).success, false);
});

test('every tag the registration offers is one a host accepts', () => {
  const offered = elementRegistration.properties.find(({ id }) => id === 'tag').choices.map(({ code }) => code);
  assert.deepEqual(offered.filter((tag) => !WEX_WEBSITE_BOX_TAGS.includes(tag)), []);
});

test('Publish sends the website version of exactly what it publishes, and Save sends none', async () => {
  const held = storage();
  const { editor, store } = open(createTestTemplateAdapter(held, { website: true }));
  await store.load();
  applyTemplate(editor, header('16'));
  assert.equal((await store.persist('save')).ok, true);
  assert.equal(publishedTestPart(held, 'header'), null);
  assert.equal((await store.persist('publish')).ok, true);
  const part = publishedTestPart(held, 'header');
  assert.equal(part.record, await recordDigest(held.getItem('wex-fixture-template-header-published')));
  assert.match(writeWebsitePart(part).html, /data-wex-desktop-padding="16"/);
  // A draft stays unseen until it is published.
  applyTemplate(editor, header('40'));
  await store.persist('save');
  assert.deepEqual(publishedTestPart(held, 'header'), part);
});

test('a host that takes no website version is published to as before, and is sent none', async () => {
  const sent = [];
  const plain = createTestTemplateAdapter(storage());
  const { editor, store } = open({ ...plain, publish: (...given) => { sent.push(given.length); return plain.publish(...given); } });
  await store.load();
  applyTemplate(editor, header('16'));
  assert.equal((await store.persist('publish')).ok, true);
  assert.deepEqual(sent, [1]);
  assert.equal(store.state().publishable, false);
});

test('what was published without a website version, or with an older one, can be published again as it is', async () => {
  const held = storage();
  const before = open(createTestTemplateAdapter(held));
  await before.store.load();
  applyTemplate(before.editor, header('16'));
  await before.store.persist('publish');
  const now = open(createTestTemplateAdapter(held, { website: true }));
  await now.store.load();
  assert.deepEqual([now.store.state().publishable, now.store.state().saveable], [true, false]);
  assert.equal((await now.store.persist('publish')).ok, true);
  assert.equal(now.store.state().publishable, false);
  assert.equal(publishedTestPart(held, 'header').schema, 'wex-website-part@1');
  held.setItem('wex-fixture-template-header-website', '{"schema":"wex-website-part@0"}');
  const older = open(createTestTemplateAdapter(held, { website: true }));
  await older.store.load();
  assert.equal(older.store.state().publishable, true);
  // A list that cannot be read is no reason to publish again, nor to keep the template from opening.
  const broken = open({ ...createTestTemplateAdapter(held, { website: true }), website: async () => { throw new Error('offline'); } });
  assert.equal(await broken.store.load(), true);
  assert.equal(broken.store.state().publishable, false);
});

test('a refused pair changes neither the record nor its website version', async () => {
  const held = storage();
  const adapter = createTestTemplateAdapter(held, { website: true });
  await adapter.publish(...await pair(header('16')));
  const kept = new Map(held.held);
  const [template, made] = await pair(header('40'));
  const other = await templateForWebsite(header('64'));
  await assert.rejects(adapter.publish(template, { ...made, part: other.part }), /another record/);
  await assert.rejects(adapter.publish(template, { ...made, part: { ...made.part, root: { tag: 'script', attributes: {}, children: [] } } }));
  // An older Studio, which sends none.
  await assert.rejects(adapter.publish(template), /older Studio/);
  await assert.rejects(createTestTemplateAdapter(held, { website: true, fail: true }).publish(template, made));
  assert.deepEqual(held.held, kept);
});

test('of two at once, the last whole pair stays, never one\'s record with the other\'s version', async () => {
  const held = storage();
  const adapter = createTestTemplateAdapter(held, { website: true });
  await Promise.all([adapter.publish(...await pair(header('16'))), adapter.publish(...await pair(header('40')))]);
  assert.equal(publishedTestPart(held, 'header').record, await recordDigest(held.getItem('wex-fixture-template-header-published')));
});

test('removing a template takes its website version along', async () => {
  const held = storage();
  const adapter = createTestTemplateAdapter(held, { website: true });
  await adapter.publish(...await pair(header('16')));
  await adapter.remove('header');
  assert.equal(publishedTestPart(held, 'header'), null);
  assert.deepEqual(await adapter.website(), []);
});

test('the Foundation is published on its own, and reaches parts published before without changing them', async () => {
  const held = storage();
  await createTestTemplateAdapter(held, { website: true }).publish(...await pair(header('16')));
  const part = held.getItem('wex-fixture-template-header-website');
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(held, { website: true }));
  await store.load();
  const key = settingsKey('heading-large');
  store.preview(key, { desktop: { size: '48' }, mobile: { size: '32' } });
  await store.save(key);
  assert.equal(publishedTestFoundation(held), null);
  assert.equal(await store.publish(key), 'published');
  const first = writeWebsiteFoundation(publishedTestFoundation(held));
  assert.match(first, /width > 1024px\) \{\n:root \{ --wex-business-foundation-heading-large-size: var\(--wex-type-size-48\)/);
  assert.match(first, /width <= 767px\) \{\n:root \{ --wex-business-foundation-heading-large-size: var\(--wex-type-size-32\)/);
  store.preview(key, { desktop: { size: '40' } });
  await store.publish(key);
  assert.notEqual(writeWebsiteFoundation(publishedTestFoundation(held)), first);
  assert.equal(held.getItem('wex-fixture-template-header-website'), part);
  assert.equal(publishedTestFoundation(held).record, await recordDigest(held.getItem('wex-fixture-foundation-profile-published')));
  // Every name a part or the Foundation hands over is one the website CSS asks for, before its WEX value.
  const names = [...writeWebsitePart(JSON.parse(part)).css.matchAll(/(--wex-template-[\w-]+): /g), ...first.matchAll(/(--wex-business-foundation-[\w-]+): /g)].map(([, name]) => name);
  for (const name of names) assert.ok(css.includes(`var(${name}`), name);
});

test('a Foundation published without a website version can be published again as it is', async () => {
  const held = storage();
  const profile = businessFoundationTestSnapshot();
  const plain = createTestFoundationProfileAdapter(held);
  await plain.save(profile);
  await plain.publish(profile);
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(held, { website: true }));
  await store.load();
  const key = settingsKey('div');
  assert.equal(store.isPublishable(key), true);
  assert.equal(await store.publish(key), 'published');
  assert.equal(store.isPublishable(key), false);
  assert.deepEqual(JSON.parse(held.getItem('wex-fixture-foundation-profile-published')), profile);
  assert.deepEqual(publishedTestFoundation(held), (await foundationForWebsite(JSON.parse(held.getItem('wex-fixture-foundation-profile-published')))).foundation);
  // Nothing was ever published: nothing to publish again.
  const fresh = createFoundationProfileStore(createTestFoundationProfileAdapter(storage(), { website: true }));
  await fresh.load();
  assert.equal(fresh.isPublishable(key), false);
});

test('a Studio build has the website CSS exactly as generated, its fonts, and what they belong to', async () => {
  const output = new URL('../studio-host-dist/', import.meta.url);
  const website = WexWebsiteReleaseSchema.parse(JSON.parse(await readFile(new URL('website.json', output), 'utf8')));
  const manifest = JSON.parse(await readFile(new URL('manifest.json', output), 'utf8'));
  const [fonts, rules] = await Promise.all(website.styles.map((path) => readFile(new URL(path, output), 'utf8')));
  assert.equal(rules, css);
  assert.match(fonts, /@font-face/);
  assert.doesNotMatch(fonts, /https?:/);
  assert.deepEqual(manifest.styles.filter((path) => website.styles.includes(path)), []);
  // Its one script is the source as it stands, and no part of the Studio.
  assert.deepEqual(await Promise.all(website.scripts.map((path) => readFile(new URL(path, output), 'utf8'))), [websiteScript()]);
  assert.notEqual(website.scripts[0], manifest.entry);
  // And it lists the kit that is in it, for who installs it (ADR 0052).
  const kit = await readKitRelease(await readFile(new URL('kit.json', output), 'utf8'));
  const templates = await kitTemplates(fileURLToPath(new URL('../../../kits/scuba', import.meta.url)), () => {});
  assert.deepEqual([kit.id, kit.parts.map(({ template }) => template)], ['scuba', templates]);
  assert.ok((await kitVersions(fileURLToPath(new URL('../../../kits/scuba', import.meta.url)), templates)).header.includes(kit.parts.find(({ id }) => id === 'header')?.digest));
});
