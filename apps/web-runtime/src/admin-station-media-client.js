/**
 * The adapter for the WEX media library over HTTP, `wex-media@1` (ADR 0067; docs/integration/wex-media.md). A host gives its address, and who may do what is
 * asked there with every request: the browser sends the sign-in of the website itself.
 * @typedef {import('@weerax/schemas').WexMediaAdapter} MediaAdapter
 * @typedef {{ status: number, received?: number }} Refusal
 */

/** How often a part is tried again before the upload is given up, each wait twice the last. */
const TRIES = 5;
const FIRST_WAIT = 500;

/** Why it was not done, in the library's words. */
class MediaRefused extends Error {
  /** @param {string} words @param {Refusal} why */
  constructor(words, { status, received }) {
    super(words);
    this.status = status;
    this.received = received;
  }
}

/**
 * @param {string} address what a path is put behind, such as `https://example.com/?wex-media=`
 * @param {(address: string, options?: RequestInit) => Promise<Response>} request
 * @param {(wait: number) => Promise<void>} [pause]
 * @returns {MediaAdapter}
 */
export function createMediaClient(address, request, pause = (wait) => new Promise((resolve) => { setTimeout(resolve, wait); })) {
  /** @param {string} path @param {RequestInit} [options] @returns {Promise<any>} */
  async function ask(path, options = {}) {
    /** @type {Response} */
    let response;
    try {
      response = await request(address + path, { credentials: 'same-origin', cache: 'no-store', ...options, headers: { 'x-wex-media': '1' } });
    } catch {
      throw new MediaRefused('The media library could not be reached. Check the connection and try again.', { status: 0 });
    }
    const said = await response.json().catch(() => null);
    if (!response.ok || said === null) throw new MediaRefused(said?.error ?? 'The media library gave no answer that could be read.', { status: response.ok ? 502 : response.status, received: said?.received });
    return said;
  }
  /** @param {string} path @param {unknown} [body] */
  const tell = (path, body = {}) => ask(path, { method: 'POST', body: JSON.stringify(body) });
  /** A lost connection or a server that is busy may be right a moment later. @param {unknown} cause */
  const mayPass = (cause) => cause instanceof MediaRefused && (cause.status === 0 || cause.status >= 500);
  /** @template T @param {() => Promise<T>} work @returns {Promise<T>} */
  async function stubborn(work) {
    for (let tries = 1; ; tries += 1) {
      try {
        return await work();
      } catch (cause) {
        if (!mayPass(cause) || tries >= TRIES) throw cause;
        await pause(FIRST_WAIT * 2 ** (tries - 1));
      }
    }
  }

  return {
    open: () => ask(''),
    find: (filter) => {
      const query = new URLSearchParams();
      for (const [name, value] of Object.entries(filter)) if (value) query.set(name, value === true ? '1' : String(value));
      return ask(`assets${query.size ? `&${query}` : ''}`);
    },
    get: async (id) => (await ask(`assets/${id}`)).asset,
    async upload(file, { folder, signal, progress }) {
      const { upload } = await tell('uploads', { name: file.name, size: file.size, folder });
      const at = `uploads/${upload.id}`;
      try {
        let received = 0;
        while (received < file.size) {
          if (signal?.aborted) throw new MediaRefused('Stopped.', { status: 499 });
          const from = received;
          received = await stubborn(async () => {
            try {
              const body = /** @type {Blob} */ (file.slice(from, from + upload.part));
              return (await ask(`${at}/part/${from}`, { method: 'POST', body })).upload.received;
            } catch (cause) {
              // It had arrived, and only the answer was lost.
              if (cause instanceof MediaRefused && cause.status === 409 && (cause.received ?? 0) > from) return cause.received;
              throw cause;
            }
          });
          progress?.(received);
        }
        if (signal?.aborted) throw new MediaRefused('Stopped.', { status: 499 });
        return (await stubborn(() => tell(`${at}/finish`))).asset;
      } catch (cause) {
        // Nothing of it stays; what cannot be told is cleaned up by the library itself.
        void tell(`${at}/drop`).catch(() => {});
        throw cause;
      }
    },
    change: async (id, revision, words) => (await tell(`assets/${id}`, { ...words, revision })).asset,
    bin: async (id) => (await tell(`assets/${id}/bin`)).asset,
    restore: async (id) => (await tell(`assets/${id}/restore`)).asset,
    remove: async (id) => { await tell(`assets/${id}/delete`); },
    publish: async (id) => (await tell(`assets/${id}/publish`)).asset,
    unpublish: async (id) => (await tell(`assets/${id}/unpublish`)).asset,
    addFolder: async (name, parent) => (await tell('folders', { name, parent })).folder,
    changeFolder: async (id, words) => (await tell(`folders/${id}`, words)).folder,
    removeFolder: async (id) => { await tell(`folders/${id}/delete`); },
  };
}
