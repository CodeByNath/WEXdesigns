/**
 * The activity tabs of a combo section (Description, Snapshot, Meeting, Itinerary, Info, FAQ / Booking), one per
 * combo, in the existing Toggle / Small Horizontal look. The Overview editor's combo names produce them: any number
 * of combos, renamed, added or removed. A combo keeps its own content by its key (its place in `groups`); a combo
 * added in the editor has no content yet, so its panel is empty.
 * @typedef {{ key: string, name: string }} Combo
 */

/** @type {WeakMap<Element, (combos: Combo[]) => void>} */
const builders = new WeakMap();

/* Its own element helper: it imports nothing, so the sections can use it without an import cycle. */
/** @param {Document} document @param {'nav' | 'div' | 'button'} tag @param {string} className @param {string} [text] */
function node(document, tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/**
 * @template {{ label: string }} Group
 * @param {Document} document
 * @param {{ tabsClass: string, label: string, panelClass: string, groups: ReadonlyArray<Group>, content: (group: Group, index: number) => ReadonlyArray<Node> }} options
 */
export function createComboTabs(document, { tabsClass, label, panelClass, groups, content }) {
  const tabs = node(document, 'nav', `wex-admin-notifications__filters wex-admin-notifications__filters--toggle wex-admin-product-combo-tabs ${tabsClass}`);
  tabs.setAttribute('aria-label', label);
  const panel = node(document, 'div', panelClass);
  panel.setAttribute('role', 'region');
  let selected = '0';
  /** @param {Combo | undefined} combo */
  const show = (combo) => {
    const index = Number(combo?.key);
    const group = groups[index];
    panel.setAttribute('aria-label', combo?.name ?? '');
    panel.replaceChildren(...(group ? content(group, index) : []));
  };
  /** @param {Combo[]} combos */
  const build = (combos) => {
    if (!combos.some((combo) => combo.key === selected)) selected = combos[0]?.key ?? '';
    const buttons = combos.map((combo) => {
      const button = node(document, 'button', 'wex-admin-notifications__tab wex-admin-notifications__tab--small-horizontal', combo.name);
      button.setAttribute('type', 'button');
      button.setAttribute('aria-pressed', String(combo.key === selected));
      button.addEventListener('click', () => {
        selected = combo.key;
        buttons.forEach((tab, at) => tab.setAttribute('aria-pressed', String(combos[at]?.key === selected)));
        show(combo);
      });
      return button;
    });
    tabs.replaceChildren(...buttons);
    show(combos.find((combo) => combo.key === selected));
  };
  builders.set(tabs, build);
  build(groups.map((group, index) => ({ key: String(index), name: group.label })));
  return { tabs, panel };
}

/**
 * Rebuilds every combo section's tabs under a root. An emptied name keeps that combo's starting name; a new combo
 * gets its tab once it is named.
 * @param {ParentNode} root @param {ReadonlyArray<Combo>} combos @param {ReadonlyArray<string>} fallback
 */
export function setComboTabs(root, combos, fallback) {
  const named = combos
    .map(({ key, name }) => ({ key, name: name.trim() || fallback[Number(key)] || '' }))
    .filter((combo) => combo.name);
  for (const tabs of root.querySelectorAll('.wex-admin-product-combo-tabs')) builders.get(tabs)?.(named);
}
