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

/** The places every website has. The kit is for no website yet, so there are no pages to choose from; the business does that in its own Studio. */
const PLACES = {
  archive: [{ title: null, types: [{ code: 'all', name: 'All archives', items: false }, { code: 'search', name: 'Search results', items: false }] }],
  singular: [{ title: null, types: [
    { code: 'all', name: 'All singular', items: false }, { code: 'front-page', name: 'Front page', items: false },
    { code: 'page', name: 'Pages', items: false }, { code: 'not-found', name: '404 page', items: false },
  ] }],
};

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
  overview: () => ask(request, 'GET', 'overview'),
  conditions: {
    list: () => ask(request, 'GET', 'conditions'),
    /** @param {{ template: string }} record */
    save: (record) => ask(request, 'PUT', `conditions/${record.template}`, record),
    places: async () => PLACES,
  },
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
