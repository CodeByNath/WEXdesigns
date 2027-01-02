import { WexMediaAssetSchema, WexMediaFolderSchema, WexMediaLibrarySchema, WexMediaPageSchema } from '@weerax/schemas';
import { hasMethods } from './admin-station-host-state.js';
import { createMediaClient } from './admin-station-media-client.js';

/**
 * The media library of a host (ADR 0067). WEX keeps nothing of it: each thing shown was just asked. Without one there is no Media, and choosing an
 * image is what it was.
 * @typedef {import('@weerax/schemas').WexMediaAdapter} MediaAdapter
 * @typedef {import('@weerax/schemas').WexMediaAsset} MediaAsset
 * @typedef {import('@weerax/schemas').WexMediaFolder} MediaFolder
 * @typedef {import('@weerax/schemas').WexMediaKind} MediaKind
 */
export const MEDIA_OWNER = 'media';
const METHODS = /** @type {const} */ (['open', 'find', 'get', 'upload', 'change', 'bin', 'restore', 'remove', 'publish', 'unpublish', 'addFolder', 'changeFolder', 'removeFolder']);

/** Every answer is checked before it is used, whoever made the adapter. @param {MediaAdapter} given @returns {MediaAdapter} */
function checked(given) {
  const asset = (/** @type {unknown} */ answer) => WexMediaAssetSchema.parse(answer);
  return {
    open: async () => WexMediaLibrarySchema.parse(await given.open()),
    find: async (filter) => WexMediaPageSchema.parse(await given.find(filter)),
    get: async (id) => asset(await given.get(id)),
    upload: async (file, to) => asset(await given.upload(file, to)),
    change: async (id, revision, words) => asset(await given.change(id, revision, words)),
    bin: async (id) => asset(await given.bin(id)),
    restore: async (id) => asset(await given.restore(id)),
    remove: (id) => given.remove(id),
    publish: async (id) => asset(await given.publish(id)),
    unpublish: async (id) => asset(await given.unpublish(id)),
    addFolder: async (name, parent) => WexMediaFolderSchema.parse(await given.addFolder(name, parent)),
    changeFolder: async (id, words) => WexMediaFolderSchema.parse(await given.changeFolder(id, words)),
    removeFolder: (id) => given.removeFolder(id),
  };
}

/** @type {WeakMap<Element, MediaAdapter>} */
const adapters = new WeakMap();

/** What a host gave as its library: the address of a WEX one on its own website, or an adapter. @param {unknown} given @param {string} base @returns {MediaAdapter | null} */
export function mediaAdapterFrom(given, base) {
  if (typeof given === 'string') {
    // Only its own website: the sign-in of the person goes with every request.
    const isOwn = URL.canParse(given, base) && new URL(given, base).origin === new URL(base).origin;
    return isOwn ? checked(createMediaClient(new URL(given, base).href, (address, options) => fetch(address, options))) : null;
  }
  return hasMethods(given, METHODS) ? checked(/** @type {MediaAdapter} */ (given)) : null;
}

/** Registers the host's library for one mounted Admin shell; anything else is ignored. @param {Element} shell @param {unknown} given */
export function setMediaAdapter(shell, given) {
  const adapter = mediaAdapterFrom(given, shell.ownerDocument.baseURI);
  if (adapter) adapters.set(shell, adapter);
}

/** @param {Element} shell */
export const mediaAdapterFor = (shell) => adapters.get(shell) ?? null;

/** Its words for the person, where it has any. @param {unknown} cause */
export const mediaProblem = (cause) => (cause instanceof Error && cause.name !== 'ZodError' && cause.message ? cause.message : 'The media library gave an answer that cannot be used.');

/** @param {number} bytes */
export function sizeWords(bytes) {
  const [amount, unit] = bytes >= 1048576 ? [bytes / 1048576, 'MB'] : [Math.max(1, bytes / 1024), 'KB'];
  return `${amount >= 10 ? Math.round(amount) : Math.round(amount * 10) / 10} ${unit}`;
}

/** Each folder after the one it is in, with how deep it is. @param {readonly MediaFolder[]} folders @returns {Array<MediaFolder & { deep: number }>} */
export function foldersInOrder(folders) {
  /** @param {string | null} parent @param {number} deep @returns {Array<MediaFolder & { deep: number }>} */
  const under = (parent, deep) => folders.filter((folder) => folder.parent === parent).flatMap((folder) => [{ ...folder, deep }, ...under(folder.id, deep + 1)]);
  return under(null, 0);
}

/** The folders a folder may be moved to: not itself, nor what is in it. @param {readonly MediaFolder[]} folders @param {string} id */
export function foldersFor(folders, id) {
  const inside = new Set([id]);
  for (const { id: each, parent } of foldersInOrder(folders)) if (parent !== null && inside.has(parent)) inside.add(each);
  return folders.filter((folder) => !inside.has(folder.id));
}
