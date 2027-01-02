import assert from 'node:assert/strict';
import test from 'node:test';

import { WEX_NEW_WEBSITE_SETTINGS, WEX_WEBSITE_SETTINGS, WexDeploymentOrderSchema, WexDeploymentSchema } from '../dist/index.js';

const digest = `sha384-${'A'.repeat(64)}`;
const release = `wex-studio-v1-${'a'.repeat(40)}`;
const deployment = () => ({
  schema: 'wex-deployment@1', version: '1.0.0', sourceSha: 'a'.repeat(40), trial: false,
  studio: { contract: 'wex-studio-host@1', releaseId: release, manifestUrl: `https://example.com/${release}/manifest.json`, manifestDigest: digest },
  shell: { contract: 'wex-shell@1', version: '1.2.0', folder: 'wex-shell-1-2-0' },
  starts: { foundation: { record: 'foundation/record.json', website: 'foundation/website.json' }, settings: { ...WEX_NEW_WEBSITE_SETTINGS } },
  needs: { php: '8.0.0', wordpress: '6.1.0', contracts: ['wex-shell@1'] },
  files: { 'shell/index.php': digest },
});
const order = () => ({
  schema: 'wex-deployment-order@1', action: 'connect', package: digest, replaces: 'a-theme', window: null,
  target: { installation: 'a'.repeat(32), address: 'https://example.com', environment: 'staging' },
});
const takes = (schema, value) => schema.safeParse(value).success;

test('a new website starts with every setting there is', () => {
  assert.deepEqual(WEX_NEW_WEBSITE_SETTINGS, { 'admin-bar': false, 'page-title': false, 'exit-link': true });
  assert.deepEqual(Object.keys(WEX_NEW_WEBSITE_SETTINGS), [...WEX_WEBSITE_SETTINGS]);
});

test('a package names its files, its shell and its Studio exactly', () => {
  assert.ok(takes(WexDeploymentSchema, deployment()));
  for (const path of ['../index.php', '/index.php', 'shell/../index.php', 'shell//index.php', 'shell/.htaccess', 'shell\\index.php']) {
    assert.ok(!takes(WexDeploymentSchema, { ...deployment(), files: { [path]: digest } }), path);
  }
  const { shell, studio, starts } = deployment();
  assert.ok(!takes(WexDeploymentSchema, { ...deployment(), shell: { ...shell, folder: 'wex-shell-1-0-0' } }));
  assert.ok(!takes(WexDeploymentSchema, { ...deployment(), studio: { ...studio, manifestUrl: 'http://example.com/manifest.json' } }));
  assert.ok(!takes(WexDeploymentSchema, { ...deployment(), starts: { ...starts, settings: { 'admin-bar': false } } }));
  assert.ok(!takes(WexDeploymentSchema, { ...deployment(), more: true }));
});

test('an order names one website, and a theme to replace only when connecting', () => {
  assert.ok(takes(WexDeploymentOrderSchema, order()));
  assert.ok(takes(WexDeploymentOrderSchema, { ...order(), replaces: null }));
  for (const action of ['new', 'update', 'rollback', 'confirm', 'recover']) {
    assert.ok(!takes(WexDeploymentOrderSchema, { ...order(), action }), action);
    assert.ok(takes(WexDeploymentOrderSchema, { ...order(), action, replaces: null }), action);
  }
  assert.ok(!takes(WexDeploymentOrderSchema, { ...order(), target: { ...order().target, environment: 'live' } }));
  assert.ok(!takes(WexDeploymentOrderSchema, { ...order(), target: undefined }));
});

test('a window is for putting WEX on a live website, and names who watches and until when', () => {
  const live = { ...order(), target: { ...order().target, environment: 'production' } };
  const window = { supervisor: 'The Owner', until: '2027-02-01T10:30:00Z' };
  assert.ok(takes(WexDeploymentOrderSchema, { ...live, window }));
  assert.ok(takes(WexDeploymentOrderSchema, live));
  assert.ok(!takes(WexDeploymentOrderSchema, { ...order(), window }));
  for (const action of ['rollback', 'confirm', 'recover']) assert.ok(!takes(WexDeploymentOrderSchema, { ...live, action, replaces: null, window }), action);
  for (const wrong of [undefined, {}, { ...window, supervisor: ' ' }, { ...window, until: '2027-02-01' }, { ...window, until: '2027-02-01T10:30:00+10:00' }, { ...window, more: 1 }]) {
    assert.ok(!takes(WexDeploymentOrderSchema, { ...live, window: wrong }), JSON.stringify(wrong));
  }
});

test('a package says which kit was chosen, and it is the one that is in it', () => {
  const none = { kit: null, installation: null };
  assert.ok(takes(WexDeploymentSchema, { ...deployment(), selection: none }));
  assert.ok(!takes(WexDeploymentSchema, { ...deployment(), selection: { ...none, installation: 'a'.repeat(32) } }));
  assert.ok(!takes(WexDeploymentSchema, { ...deployment(), selection: none, files: { ...deployment().files, 'kit/parts/header.json': digest } }));
  const [version, other] = ['a', 'b'].map((letter) => `sha256-${letter.repeat(64)}`);
  const kit = { contract: 'wex-kit@1', id: 'dance', version, parts: [{ id: 'header', kind: 'header', digest: version, media: [], path: 'kit/parts/header.json' }], foundation: { digest: version, path: 'kit/foundation.json' }, files: [] };
  const files = { ...deployment().files, 'kit/parts/header.json': digest, 'kit/foundation.json': digest };
  const chosen = { kit: { id: 'dance', version }, installation: null };
  assert.ok(takes(WexDeploymentSchema, { ...deployment(), kit, files, selection: chosen }));
  assert.ok(takes(WexDeploymentSchema, { ...deployment(), kit, files, selection: { ...chosen, installation: 'a'.repeat(32) } }));
  for (const selection of [undefined, none, { ...chosen, kit: { id: 'bakery', version } }, { ...chosen, kit: { id: 'dance', version: other } }, { ...chosen, installation: 'everyone' }, { kit: chosen.kit }]) {
    assert.ok(!takes(WexDeploymentSchema, { ...deployment(), kit, files, selection }), JSON.stringify(selection));
  }
  assert.ok(!takes(WexDeploymentSchema, { ...deployment(), kit, files: { ...files, 'kit/parts/footer.json': digest }, selection: chosen }));
});
