import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { CONNECTION_PARTS, CONNECTION_PILLS, CONNECTIONS_OWNER, connectionChoices, connectionStoreFor } from './admin-station-studio-connections-state.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * Tools, Connections (ADR 0064): a row for each thing the Studio may do on the host's website, and the Modal that shows one in full and takes the
 * decision. All words about it are the host's and are set as text.
 * @typedef {import('./admin-station-studio-connections-state.js').Connection} Connection
 */

/** @param {Document} document @param {string} tag @param {string} className @param {string} [text] */
function element(document, tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** @param {Document} document @param {string} tone @param {string} label */
function button(document, tone, label) {
  const node = /** @type {HTMLButtonElement} */ (element(document, 'button', `wex-button wex-button--small wex-button--${tone}`, label));
  node.type = 'button';
  return node;
}

/** @param {HTMLElement} pill @param {Connection['status']} status */
function paintPill(pill, status) {
  const [mode, word] = CONNECTION_PILLS[status];
  pill.className = `wex-pill-notification-status wex-pill-notification-status--${mode}`;
  pill.textContent = word;
}

/** @param {NonNullable<Connection['decision']>} decision */
const decidedWords = ({ is, by, at }) => `${is === 'approved' ? 'Approved' : 'Declined'} by ${by ?? 'someone who is no longer here'}, ${new Date(at).toLocaleString()}.`;

/** One is known by its id, and one the host does not know by its name. @param {Connection} connection */
const keyOf = ({ id, name }) => (id === null ? `name ${name}` : `id ${id}`);

/**
 * Opens one connection in the Modal. Closing it decides nothing.
 * @param {HTMLElement} shell @param {string} key @param {HTMLElement} [trigger] without one it opened by itself
 */
function openConnection(shell, key, trigger) {
  const store = connectionStoreFor(shell);
  const held = () => store?.state().now?.connections.find((each) => keyOf(each) === key);
  const first = held();
  if (!store || !first) return;
  const document = shell.ownerDocument;
  const opener = document.activeElement;
  const pill = element(document, 'span', '');
  const body = element(document, 'div', 'wex-admin-connection');
  const facts = element(document, 'div', 'wex-admin-connection__facts');
  const message = element(document, 'p', 'wex-admin-connection__words wex-type-navigation-small-semibold');
  message.setAttribute('role', 'status');
  // Above the parts, so that it is in sight whatever has been scrolled to: it stays at the top.
  body.append(message, facts);
  const choices = element(document, 'div', 'wex-admin-shell__drawer-footer-actions');
  let busy = false;

  function paint() {
    const connection = held();
    const { now, known } = store?.state() ?? { now: null, known: false };
    if (!connection || !now) { choices.replaceChildren(); return; }
    paintPill(pill, connection.status);
    const said = [connection.reason, connection.decision && decidedWords(connection.decision),
      connection.status !== 'unavailable' && !now.mayDecide ? 'Only an administrator of this website can decide this.' : null].filter((words) => words !== null);
    const list = element(document, 'dl', 'wex-admin-connection__parts');
    const { about } = connection;
    if (about) {
      for (const [part, title] of CONNECTION_PARTS) {
        const group = element(document, 'div', 'wex-admin-connection__part');
        group.append(element(document, 'dt', 'wex-type-navigation-small-semibold', title), element(document, 'dd', 'wex-type-body-small-regular', about[part]));
        list.append(group);
      }
    }
    facts.replaceChildren(...said.map((words) => element(document, 'p', 'wex-admin-connection__words wex-type-body-small-regular', words)), ...(about ? [list] : []));
    choices.replaceChildren(...connectionChoices(connection, now.mayDecide).map(({ decision, label, tone }) => {
      const each = button(document, tone, label);
      each.disabled = busy || !known;
      each.addEventListener('click', () => { void decide(connection, decision, label); });
      return each;
    }));
  }

  /** @param {Connection} connection what was shown when it was pressed @param {import('./admin-station-studio-connections-state.js').Decision} decision @param {string} label */
  async function decide(connection, decision, label) {
    if (busy || !store) return;
    busy = true;
    message.textContent = 'Saving…';
    // Before the pressed button is taken away, so that the keyboard stays in the Modal.
    focusClose();
    paint();
    const problem = await store.decide(connection, decision);
    busy = false;
    message.textContent = problem ?? (decision === 'approved' ? 'Approved. You can go on in the Studio.' : 'Saved. It is no longer used.');
    paint();
    if (!problem && label === 'Not now') modal?.close();
  }

  const stop = store.onChange(paint);
  const modal = openAdminModalEditor(shell, {
    owner: `connection-${key}`, label: first.name, icon: 'link', body, trigger, action: pill, choices,
    actions: { state: () => ({ dirty: false, publishable: false, saveable: false, canUndo: false }), undo: () => {}, menu: () => [], run: () => {} },
    onClose: () => {
      stop();
      // One that opened by itself gives the keyboard back to where it was, unless it has gone elsewhere.
      if (!trigger && document.activeElement === document.body && opener instanceof HTMLElement && opener.isConnected) opener.focus();
    },
  });
  if (!modal) { stop(); return; }
  /** Never a decision, so a key held down cannot take one. */
  function focusClose() {
    const close = body.closest('.wex-admin-modal__surface')?.querySelector('.wex-admin-modal__footer > button');
    if (close instanceof HTMLElement) close.focus();
  }
  paint();
  focusClose();
}

/** Tools, Connections: the page with all of them, read again each time it is opened. @param {HTMLElement} shell */
export function mountConnectionsBody(shell) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  const store = connectionStoreFor(shell);
  if (!(main instanceof HTMLElement) || !store) return;
  const document = shell.ownerDocument;
  const page = element(document, 'div', 'wex-admin-connections');
  const module = element(document, 'section', 'wex-admin-overview');
  const heading = element(document, 'h2', 'wex-component-title', 'Connections');
  heading.id = 'wex-admin-connections-title';
  // Has the keyboard once Try again is gone.
  heading.tabIndex = -1;
  module.setAttribute('aria-labelledby', heading.id);
  const header = element(document, 'div', 'wex-admin-overview__header');
  header.append(heading);
  const note = element(document, 'p', 'wex-admin-connection__words wex-type-body-small-regular');
  note.setAttribute('role', 'status');
  const again = button(document, 'neutral', 'Try again');
  again.classList.add('wex-admin-connections__again');
  again.addEventListener('click', () => { heading.focus(); note.textContent = 'Loading…'; void store.load(); });
  const list = element(document, 'ul', 'wex-admin-module-rows');
  list.setAttribute('aria-labelledby', heading.id);
  module.append(header, note, again, list);
  page.append(module);

  /** Rows are kept, so that an open Modal's button stays on the page. @type {Map<string, { item: HTMLElement, pill: HTMLElement }>} */
  const rows = new Map();
  /** @param {Connection} connection */
  const rowOf = (connection) => {
    const key = keyOf(connection);
    const row = rows.get(key);
    if (row) return row;
    const item = element(document, 'li', 'wex-admin-module-row wex-admin-connections__row');
    const end = element(document, 'span', 'wex-admin-connections__end');
    const pill = element(document, 'span', '');
    const review = /** @type {HTMLButtonElement} */ (element(document, 'button', 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small'));
    review.type = 'button';
    review.title = `Review ${connection.name}`;
    review.setAttribute('aria-label', review.title);
    review.setAttribute('aria-haspopup', 'dialog');
    review.setAttribute('aria-expanded', 'false');
    review.append(createSystemIcon(document, 'eye'));
    review.addEventListener('click', () => openConnection(shell, key, review));
    end.append(pill, review);
    item.append(element(document, 'span', 'wex-admin-connections__name wex-type-body-small-regular', connection.name), end);
    const made = { item, pill };
    rows.set(key, made);
    return made;
  };

  const paint = () => {
    // Another page has taken its place.
    if (!page.isConnected) { stop(); return; }
    const { now, problem } = store.state();
    note.textContent = problem || (!now ? 'Loading…' : now.connections.length ? 'What this Studio may do on your website.' : 'There is nothing to approve.');
    again.hidden = !problem;
    list.replaceChildren(...(now?.connections ?? []).map((connection) => {
      const { item, pill } = rowOf(connection);
      paintPill(pill, connection.status);
      return item;
    }));
  };
  const stop = store.onChange(paint);
  main.replaceChildren(page);
  paint();
  void store.load();
}

/** Once, when the Studio opens: asks who may decide about the first connection nothing was decided for, unless something else is open by then.
 * A failure is no reason to disturb: the page says what is wrong. @param {HTMLElement} shell */
export async function askAboutConnections(shell) {
  const store = connectionStoreFor(shell);
  if (!store || !await store.load()) return;
  const { now } = store.state();
  const asked = now?.mayDecide ? now.connections.find(({ status }) => status === 'ask') : undefined;
  if (asked && shell.isConnected && shell.dataset.adminModal !== 'open' && shell.dataset.adminDrawer !== 'open') openConnection(shell, keyOf(asked));
}
export { CONNECTIONS_OWNER };
