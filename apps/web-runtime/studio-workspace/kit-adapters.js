// The WEX Studio's own storage (ADR 0052): the adapters of ADR 0047 and 0040 over the kit files the workspace server keeps.
// Local only, never part of a Studio build.

/** Where the workspace server answers. */
export const KIT_PATH = '/__wex-kit';

/** @typedef {(address: string, options?: RequestInit) => Promise<Response>} Fetch */

/** @param {Fetch} request @param {string} method @param {string} path @param {unknown} [body] */
async function ask(request, method, path, body) {
  const answer = await request(`${KIT_PATH}/${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!answer.ok) throw new Error(`The kit files answered ${answer.status}.`);
  return answer.json();
}

/** @param {Fetch} request */
export const createKitTemplateAdapter = (request) => ({
  /** @param {string} id */
  load: async (id) => {
    const { saved, published } = await ask(request, 'GET', `templates/${id}`);
    return { template: saved, published };
  },
  list: () => ask(request, 'GET', 'templates'),
  /** @param {{ id: string }} template */
  save: (template) => ask(request, 'PUT', `templates/${template.id}/saved`, template),
  /** @param {{ id: string }} template */
  publish: (template) => ask(request, 'PUT', `templates/${template.id}/published`, template),
  /** @param {string} id */
  remove: (id) => ask(request, 'DELETE', `templates/${id}`),
});

/** @param {Fetch} request */
export const createKitFoundationAdapter = (request) => ({
  load: async () => {
    const { saved, published } = await ask(request, 'GET', 'foundation');
    return { profile: saved, published };
  },
  /** @param {unknown} profile */
  save: (profile) => ask(request, 'PUT', 'foundation/saved', profile),
  /** @param {unknown} profile */
  publish: (profile) => ask(request, 'PUT', 'foundation/published', profile),
});
