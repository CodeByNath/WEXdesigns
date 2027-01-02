import { WEX_MEDIA_ENDINGS } from '@weerax/schemas';
import { button, element } from './admin-station-media-parts.js';
import { mediaProblem } from './admin-station-media-state.js';

/**
 * Files on their way into the library, one after the other: a line for each, with how far it is and a way to stop it. One that failed says why until it
 * is taken away.
 * @param {Document} document @param {import('./admin-station-media-state.js').MediaAdapter} adapter @param {readonly import('./admin-station-media-state.js').MediaKind[]} kinds
 * @param {(asset: import('./admin-station-media-state.js').MediaAsset) => void} onAdded
 */
export function createMediaUploads(document, adapter, kinds, onAdded) {
  const list = element(document, 'ul', 'wex-admin-module-rows wex-admin-media__uploads');
  list.setAttribute('aria-label', 'Files being added');
  list.hidden = true;
  const chooser = document.createElement('input');
  chooser.type = 'file';
  chooser.multiple = true;
  chooser.hidden = true;
  chooser.accept = kinds.flatMap((kind) => [...WEX_MEDIA_ENDINGS[kind]]).join(',');
  /** @type {Promise<void>} */
  let last = Promise.resolve();

  /** @param {File} file @param {string | null} folder */
  function add(file, folder) {
    const row = element(document, 'li', 'wex-admin-module-row wex-admin-media__upload');
    const words = element(document, 'span', 'wex-admin-media__words wex-type-body-small-regular', `${file.name}: waiting`);
    words.setAttribute('role', 'status');
    const stop = button(document, 'borderless', 'Cancel');
    const signal = { aborted: false };
    const leave = () => { row.remove(); list.hidden = !list.children.length; };
    stop.addEventListener('click', () => { signal.aborted = true; leave(); });
    row.append(words, stop);
    list.append(row);
    list.hidden = false;
    last = last.then(async () => {
      if (signal.aborted) return;
      words.textContent = `${file.name}: 0%`;
      try {
        const asset = await adapter.upload(file, { folder, signal, progress: (received) => { words.textContent = `${file.name}: ${Math.floor((received / file.size) * 100)}%`; } });
        leave();
        onAdded(asset);
      } catch (cause) {
        if (signal.aborted) return;
        words.textContent = `${file.name}: ${mediaProblem(cause)}`;
        stop.textContent = 'Close';
      }
    });
  }
  /** @type {() => string | null} */
  let folderNow = () => null;
  chooser.addEventListener('change', () => {
    const files = [...(chooser.files ?? [])];
    chooser.value = '';
    for (const file of files) add(file, folderNow());
  });
  return {
    element: list, chooser, add,
    /** Opens the device's own chooser. @param {() => string | null} folder */
    choose(folder) { folderNow = folder; chooser.click(); },
  };
}
