import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { WexConnectionsSchema } from '@weerax/schemas';
// The Search and the navigation name each other; the Studio, too, reaches the Search first.
import '../src/admin-station-search.js';
import { isOffered, sidebarTabInputs } from '../src/admin-station-navigation.js';
import { CONNECTION_PARTS, CONNECTION_PILLS, connectionChoices, connectionStoreFor, createConnectionStore, needsApproval, setConnectionAdapter } from '../src/admin-station-studio-connections-state.js';
import { WEBSITE_LACKS, websiteLacks } from '../src/admin-station-website-parts.js';
import { createTestConnectionAdapter } from '../studio-host/connection-test-adapter.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const [view, state, css, modal, runtime, host] = ['studio-connections.js', 'studio-connections-state.js', 'studio-connections.css', 'modal-editor.js', 'runtime.js'].map((name) => read(`../src/admin-station-${name}`)).concat(read('../src/studio-host.js'));
const storage = () => { const held = new Map(); return { getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } }; };
const labels = (connection, mayDecide = true) => connectionChoices(connection, mayDecide).map(({ label }) => label);

test('each state has a registered pill and what can be decided in it, and who may not decide is offered nothing', async () => {
  const seen = {};
  for (const given of ['ask', 'approved', 'declined', 'waiting', 'unavailable', 'reader', 'empty']) {
    const now = WexConnectionsSchema.parse(await createTestConnectionAdapter(storage(), { state: given }).load());
    const [one] = now.connections;
    seen[given] = one && [one.status, CONNECTION_PILLS[one.status][1], ...labels(one, now.mayDecide)];
  }
  assert.deepEqual(seen, {
    ask: ['ask', 'Pending', 'Not now', 'Approve'], approved: ['active', 'Active', 'Stop using it'], declined: ['declined', 'Disabled', 'Approve'],
    waiting: ['waiting', 'Pending', 'Stop using it'], unavailable: ['unavailable', 'Disabled'], reader: ['ask', 'Pending'], empty: undefined,
  });
  assert.deepEqual(CONNECTION_PARTS.map(([part]) => part), ['provider', 'purpose', 'resources', 'runs', 'permissions', 'ifApproved', 'ifDeclined']);
});

test('approving and stopping pass on the offer that was shown, and the host changes what its website draws', async () => {
  const draws = ['menus'];
  const store = createConnectionStore(createTestConnectionAdapter(storage(), { draws }));
  let told = 0;
  const stop = store.onChange(() => { told += 1; });
  assert.equal(await store.load(), true);
  assert.equal(await store.decide(store.find('scroll'), 'approved'), null);
  assert.deepEqual([store.find('scroll').status, draws, told], ['active', ['menus', 'scroll'], 2]);
  assert.equal(await store.decide(store.find('scroll'), 'declined'), null);
  assert.deepEqual([store.find('scroll').status, draws], ['declined', ['menus']]);
  stop();
  await store.load();
  assert.equal(told, 3);
});

test('a decision about something that has changed is refused, and what is true now is shown', async () => {
  const kept = storage();
  const store = createConnectionStore(createTestConnectionAdapter(kept));
  await store.load();
  const shown = store.find('scroll');
  // Someone else decides in between.
  const other = createConnectionStore(createTestConnectionAdapter(kept));
  await other.load();
  await other.decide(other.find('scroll'), 'declined');
  assert.match(await store.decide(shown, 'approved'), /changed since you opened it/);
  assert.deepEqual([store.state().known, store.find('scroll').status], [true, 'declined']);
  assert.notEqual(store.find('scroll').offer, shown.offer);
});

test('when it is not known what is true nothing can be decided, and an answer out of turn or out of shape is not shown', async () => {
  const good = await createTestConnectionAdapter(storage()).load();
  const answers = [];
  const store = createConnectionStore({ load: () => new Promise((resolve, reject) => { answers.push({ resolve, reject }); }), decide: async () => { throw new Error('No answer.'); } });
  const [first, second] = [store.load(), store.load()];
  answers[1].resolve(good);
  await second;
  answers[0].resolve({ mayDecide: false, connections: [] });
  await first;
  assert.equal(store.state().now.mayDecide, true);
  const decided = store.decide(store.find('scroll'), 'approved');
  await new Promise((resolve) => { setTimeout(resolve, 0); });
  answers[2].reject(new Error('Still no answer.'));
  assert.equal(await decided, 'No answer.');
  assert.deepEqual([store.state().known, store.state().problem, store.find('scroll').status], [false, 'Still no answer.', 'ask']);
  const reading = store.load();
  answers[3].resolve({ mayDecide: true, connections: [{ ...good.connections[0], about: { Provider: 'WEX' } }] });
  assert.equal(await reading, false);
  assert.equal(store.state().problem, 'Connections could not be read.');
});

test('Tools has Connections only with a host that has them', () => {
  const [without, other, having] = [{}, {}, {}];
  setConnectionAdapter(other, { load() {} });
  setConnectionAdapter(having, createTestConnectionAdapter(storage()));
  const tools = sidebarTabInputs.find(({ id }) => id === 'tools');
  const offered = (shell) => tools.children.filter((child) => isOffered(shell, child)).map(({ label }) => label);
  assert.deepEqual([offered(without), offered(other), offered(having)], [[], [], ['Connections']]);
  assert.equal(connectionStoreFor(other), null);
  assert.match(read('../src/admin-station-search.js'), /isOffered\(shell, entry\)/);
});

test('Publish says that an approval is missing only where that is all that is missing', async () => {
  const [ask, waiting, none] = [{}, {}, {}];
  setConnectionAdapter(ask, createTestConnectionAdapter(storage()));
  setConnectionAdapter(waiting, createTestConnectionAdapter(storage(), { state: 'waiting' }));
  for (const shell of [ask, waiting]) await connectionStoreFor(shell).load();
  assert.deepEqual([ask, waiting, none, null].map((shell) => needsApproval(shell, 'scroll')), [true, false, false, false]);
  for (const error of ['website-lacks-scroll', 'website-lacks-full-menu']) {
    assert.match(websiteLacks(error, ask), /^Saved, but not published\..*approval, under Tools, Connections\.$/);
    for (const shell of [waiting, none, null]) assert.equal(websiteLacks(error, shell), WEBSITE_LACKS[error]);
  }
  assert.equal(websiteLacks('website-lacks-menus', ask), WEBSITE_LACKS['website-lacks-menus']);
  assert.equal(websiteLacks('persistence-failed', ask), undefined);
});

test('the Modal is the shared one with its own buttons, and nothing of a host or of a design is written into it', () => {
  assert.match(modal, /if \(choices\) cancel\.textContent = 'Close';\s*footer\.append\(cancel, choices \?\? footerActions\);/);
  assert.match(view, /openAdminModalEditor\(shell, \{/);
  assert.match(view, /wex-pill-notification-status--\$\{mode\}/);
  for (const source of [view, state]) assert.doesNotMatch(source, /innerHTML|\.style\b|setProperty|fetch\(|localStorage|qsd|scuba/i);
  const registered = ['title', 'navigation-body'].map((name) => read(`../../../packages/wex/src/foundations/typography/${name}.css`)).join('');
  for (const [name] of view.matchAll(/wex-type-[a-z-]+/g)) assert.ok(registered.includes(`.${name}`), name);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb\(|\d+px|!important/i);
  assert.match(read('../src/admin-station.css'), /@import "\.\/admin-station-studio-connections\.css";/);
  assert.match(runtime, /initSidebar\(shell\);\s*void askAboutConnections\(shell\);/);
  assert.match(host, /if \(isConnectionAdapter\(options\.connectionAdapter\)\) mount\.dataset\.wexStudioConnections = 'ready';/);
});
