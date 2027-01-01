import { WexConnectionsSchema } from '@weerax/schemas';
import { createHostState, hasMethods } from './admin-station-host-state.js';

/**
 * What the Studio may do on the host's website, and the decisions about it (ADR 0064). The host's adapter has all of it: WEX keeps only the last
 * answer, to show it, and passes on yes or no with the `offer` that was shown. Without an adapter there are no Connections.
 * @typedef {import('@weerax/schemas').WexConnection} Connection
 * @typedef {import('@weerax/schemas').WexConnectionAdapter} ConnectionAdapter
 * @typedef {import('@weerax/schemas').WexConnectionDecision} Decision
 */

export const CONNECTIONS_OWNER = 'connections';
const UNREADABLE = 'Connections could not be read.';

/** The registered status pill of each, whose word it has. @type {Readonly<Record<Connection['status'], readonly ['pending' | 'active' | 'disabled', string]>>} */
export const CONNECTION_PILLS = Object.freeze({
  ask: ['pending', 'Pending'], active: ['active', 'Active'], declined: ['disabled', 'Disabled'], waiting: ['pending', 'Pending'], unavailable: ['disabled', 'Disabled'],
});

/** The parts of what a connection is about, under WEX's headings and in this order; the words are the host's. */
export const CONNECTION_PARTS = Object.freeze(/** @type {const} */ ([
  ['provider', 'Provider'], ['purpose', 'Purpose'], ['resources', 'Resources'], ['runs', 'Where it runs'], ['permissions', 'Permissions'],
  ['ifApproved', 'If you approve'], ['ifDeclined', 'If you do not approve, or stop'],
]));

/** @typedef {{ decision: Decision, label: string, tone: 'primary' | 'neutral' | 'danger' }} ConnectionChoice */
/** @type {ConnectionChoice} */
const APPROVE = Object.freeze({ decision: 'approved', label: 'Approve', tone: 'primary' });
/** @type {ConnectionChoice} */
const NOT_NOW = Object.freeze({ decision: 'declined', label: 'Not now', tone: 'neutral' });
/** @type {ConnectionChoice} */
const STOP = Object.freeze({ decision: 'declined', label: 'Stop using it', tone: 'danger' });
/** @type {Readonly<Record<Connection['status'], readonly ConnectionChoice[]>>} */
const CHOICES = Object.freeze({ ask: [NOT_NOW, APPROVE], declined: [APPROVE], active: [STOP], waiting: [STOP], unavailable: [] });

/** What can be decided about it now, the main one last. @param {Connection} connection @param {boolean} mayDecide */
export const connectionChoices = (connection, mayDecide) => (mayDecide ? CHOICES[connection.status] : []);

/** @param {ConnectionAdapter} adapter */
export function createConnectionStore(adapter) {
  const { state, load, change, onChange } = createHostState({
    parse: (answer) => WexConnectionsSchema.parse(answer), load: () => adapter.load(), unreadable: UNREADABLE,
  });
  return {
    state, load, onChange,
    /** The connection with this id, or null. @param {string} id */
    find: (id) => state().now?.connections.find((each) => each.id === id) ?? null,
    /** Passes on a decision about exactly what was shown, and gives back why it was not taken, or null. @param {Connection} shown @param {Decision} decision
     * @returns {Promise<string | null>} */
    decide: async ({ id, offer }, decision) => (id === null || offer === null ? UNREADABLE : change(() => adapter.decide(id, decision, offer))),
  };
}
/** @typedef {ReturnType<typeof createConnectionStore>} ConnectionStore */

/** @type {WeakMap<Element, ConnectionStore>} */
const stores = new WeakMap();

/** @param {unknown} value @returns {value is ConnectionAdapter} */
export const isConnectionAdapter = (value) => hasMethods(value, ['load', 'decide']);

/** Registers the host's adapter for one mounted Admin shell; anything else is ignored. @param {Element} shell @param {unknown} adapter */
export function setConnectionAdapter(shell, adapter) {
  if (isConnectionAdapter(adapter)) stores.set(shell, createConnectionStore(adapter));
}

/** @param {Element} shell */
export const connectionStoreFor = (shell) => stores.get(shell) ?? null;

/** Whether an administrator's approval is all that is missing for `name` of `websiteDraws`. @param {Element | null} shell @param {string} name */
export const needsApproval = (shell, name) => ['ask', 'declined'].includes((shell && connectionStoreFor(shell)?.find(name)?.status) ?? '');
