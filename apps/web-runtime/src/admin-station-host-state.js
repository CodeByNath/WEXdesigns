/**
 * What a host's adapter last said of something that is the host's, such as its connections (ADR 0064) or its settings (ADR 0065). It is kept only to
 * be shown: each change goes to the host, and what the host answers is what is shown next.
 * @template Now
 * @typedef {{ now: Now | null, known: boolean, problem: string }} HostState `known` is false once the last answer may no longer be true
 */

/**
 * @template Now
 * @param {{ parse: (answer: unknown) => Now, load: () => Promise<unknown>, unreadable: string }} given `unreadable` is said where the host gave no words
 */
export function createHostState({ parse, load: read, unreadable }) {
  /** @type {HostState<Now>} */
  let state = { now: null, known: false, problem: '' };
  /** Only the answer to what was asked last counts. */
  let asked = 0;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  /** @param {HostState<Now>} next */
  const set = (next) => { state = next; listeners.forEach((listener) => listener()); };
  /** The host's own words, where it gave any. @param {unknown} cause @param {string} otherwise */
  const wordsOf = (cause, otherwise) => (cause instanceof Error && cause.name !== 'ZodError' && cause.message ? cause.message : otherwise);

  /** Reads what is true now; false when that could not be known. */
  async function load() {
    const turn = asked += 1;
    try {
      const now = parse(await read());
      if (turn === asked) set({ now, known: true, problem: '' });
      return true;
    } catch (cause) {
      if (turn === asked) set({ ...state, known: false, problem: wordsOf(cause, unreadable) });
      return false;
    }
  }

  return {
    state: () => state,
    load,
    /** Has the host change something. Gives back why it was not done, in the host's words, after reading what is true now.
     * @param {() => Promise<unknown>} write resolves with what is true then @returns {Promise<string | null>} */
    async change(write) {
      const turn = asked += 1;
      try {
        const now = parse(await write());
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

/** Whether a host gave an adapter with all of these. @param {unknown} value @param {readonly string[]} names */
export const hasMethods = (value, names) => typeof value === 'object' && value !== null && names.every((name) => typeof Reflect.get(value, name) === 'function');
