/**
 * The activity tabs of a combo section (Description, Snapshot, Meeting, Itinerary, Info, FAQ / Booking), one per
 * combo, in the existing Toggle / Small Horizontal look. The Overview editor's combo names produce them: any number
 * of combos, renamed, added or removed. A combo keeps its own content by its key (its place in `groups`); a combo
 * added in the editor has no content yet, so its panel is empty.
 * An editor passes `onChange` to follow the chosen tab, the combos and whether the product is a combo.
 * @typedef {{ key: string, name: string }} Combo
 * It is first called while the tabs are being built, so it is given the `tabs` element.
 * @typedef {{ tabs: HTMLElement, selected: string, combos: Combo[], isCombo: boolean }} ComboChange
 */

/** @type {WeakMap<Element, (combos: Combo[], isCombo?: boolean) => void>} */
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
 * @param {{ tabsClass: string, label: string, panelClass: string, groups: ReadonlyArray<Group>, content: (group: Group, index: number) => ReadonlyArray<Node>, onChange?: (change: ComboChange) => void, isCombo?: boolean }} options
 */
export function createComboTabs(document, { tabsClass, label, panelClass, groups, content, onChange, isCombo = true }) {
  const tabs = node(document, 'nav', `wex-admin-notifications__filters wex-admin-notifications__filters--toggle wex-admin-product-combo-tabs ${tabsClass}`);
  tabs.setAttribute('aria-label', label);
  const panel = node(document, 'div', panelClass);
  panel.setAttribute('role', 'region');
  let selected = '0';
  let combo = isCombo;
  /** @type {Combo[]} */
  let shown = [];
  /** @param {Combo | undefined} chosen */
  const show = (chosen) => {
    const index = Number(chosen?.key);
    const group = groups[index];
    panel.setAttribute('aria-label', chosen?.name ?? '');
    panel.replaceChildren(...(group ? content(group, index) : []));
    onChange?.({ tabs, selected: chosen?.key ?? '', combos: shown, isCombo: combo });
  };
  /** @param {Combo[]} combos @param {boolean} [type] */
  const build = (combos, type = combo) => {
    combo = type;
    shown = combos;
    if (!combos.some((item) => item.key === selected)) selected = combos[0]?.key ?? '';
    const buttons = combos.map((item) => {
      const button = node(document, 'button', 'wex-admin-notifications__tab wex-admin-notifications__tab--small-horizontal', item.name);
      button.setAttribute('type', 'button');
      button.setAttribute('aria-pressed', String(item.key === selected));
      button.addEventListener('click', () => {
        selected = item.key;
        buttons.forEach((tab, at) => tab.setAttribute('aria-pressed', String(combos[at]?.key === selected)));
        show(item);
      });
      return button;
    });
    tabs.replaceChildren(...buttons);
    show(combos.find((item) => item.key === selected));
  };
  builders.set(tabs, build);
  build(groups.map((group, index) => ({ key: String(index), name: group.label })));
  return { tabs, panel };
}

/**
 * Rebuilds every combo section's tabs under a root. An emptied name keeps that combo's starting name; a new combo
 * gets its tab once it is named. `isCombo` is Overview's Type; presentation tabs do not follow it yet.
 * @param {ParentNode} root @param {ReadonlyArray<Combo>} combos @param {ReadonlyArray<string>} fallback @param {boolean} [isCombo]
 */
export function setComboTabs(root, combos, fallback, isCombo = true) {
  const named = combos
    .map(({ key, name }) => ({ key, name: name.trim() || fallback[Number(key)] || '' }))
    .filter((combo) => combo.name);
  for (const tabs of root.querySelectorAll('.wex-admin-product-combo-tabs')) builders.get(tabs)?.(named, isCombo);
}
