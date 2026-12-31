import { WexConnectionsSchema } from '@weerax/schemas';

/**
 * What the Studio may do on the host's website, and the decisions about it (ADR 0064). The host's adapter has all of it: WEX keeps only the last
 * answer, to show it, and passes on yes or no with the `offer` that was shown. Without an adapter there are no Connections.
 * @typedef {import('@weerax/schemas').WexConnection} Connection
 * @typedef {import('@weerax/schemas').WexConnections} Connections
 * @typedef {import('@weerax/schemas').WexConnectionAdapter} ConnectionAdapter
 * @typedef {import('@weerax/schemas').WexConnectionDecision} Decision
 * @typedef {{ now: Connections | null, known: boolean, problem: string }} ConnectionState `known` is false once the last answer may no longer be
 *   true, and nothing can be decided then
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
  /** @type {ConnectionState} */
  let state = { now: null, known: false, problem: '' };
  /** Only the answer to what was asked last counts. */
  let asked = 0;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  /** @param {ConnectionState} next */
  const set = (next) => { state = next; listeners.forEach((listener) => listener()); };
  /** The host's own words, where it gave any. @param {unknown} cause @param {string} otherwise */
  const wordsOf = (cause, otherwise) => (cause instanceof Error && cause.name !== 'ZodError' && cause.message ? cause.message : otherwise);

  /** Reads what is true now; false when that could not be known. */
  async function load() {
    const turn = asked += 1;
    try {
      const now = WexConnectionsSchema.parse(await adapter.load());
      if (turn === asked) set({ now, known: true, problem: '' });
      return true;
    } catch (cause) {
      if (turn === asked) set({ ...state, known: false, problem: wordsOf(cause, UNREADABLE) });
      return false;
    }
  }

  return {
    state: () => state,
    load,
    /** The connection with this id, or null. @param {string} id */
    find: (id) => state.now?.connections.find((each) => each.id === id) ?? null,
    /** Passes on a decision about exactly what was shown. Gives back why it was not taken, in the host's words, after reading what is true now.
     * @param {Connection} shown @param {Decision} decision @returns {Promise<string | null>} */
    async decide({ id, offer }, decision) {
      if (id === null || offer === null) return UNREADABLE;
      const turn = asked += 1;
      try {
        const now = WexConnectionsSchema.parse(await adapter.decide(id, decision, offer));
        if (turn === asked) set({ now, known: true, problem: '' });
        return null;
      } catch (cause) {
        await load();
        return wordsOf(cause, 'It is not known whether this was saved.');
      }
    },
    /** @param {() => void} listener @returns {() => void} stops it */
    onChange(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}
/** @typedef {ReturnType<typeof createConnectionStore>} ConnectionStore */

/** @type {WeakMap<Element, ConnectionStore>} */
const stores = new WeakMap();

/** @param {unknown} value @returns {value is ConnectionAdapter} */
export const isConnectionAdapter = (value) => typeof value === 'object' && value !== null
  && ['load', 'decide'].every((name) => typeof Reflect.get(value, name) === 'function');

/** Registers the host's adapter for one mounted Admin shell; anything else is ignored. @param {Element} shell @param {unknown} adapter */
export function setConnectionAdapter(shell, adapter) {
  if (isConnectionAdapter(adapter)) stores.set(shell, createConnectionStore(adapter));
}

/** @param {Element} shell */
export const connectionStoreFor = (shell) => stores.get(shell) ?? null;

/** Whether an administrator's approval is all that is missing for `name` of `websiteDraws`. @param {Element | null} shell @param {string} name */
export const needsApproval = (shell, name) => ['ask', 'declined'].includes((shell && connectionStoreFor(shell)?.find(name)?.status) ?? '');
