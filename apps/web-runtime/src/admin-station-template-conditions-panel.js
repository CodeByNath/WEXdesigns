import { templateConditionPlace, WEX_TEMPLATE_CONDITIONS_MAX } from '@weerax/schemas';
import { createSmallSelect } from './admin-station-property-controls.js';
import { createSystemIcon } from './admin-station-system-icons.js';
import { WHERE_NAMES, WHOLE_SITE } from './admin-station-template-conditions.js';
import { createShelfNote } from './admin-station-template-shelf.js';

/**
 * Display Conditions in the Editor's sidebar (Owner-directed, 27 December 2026, after the Owner's page editor reference): each condition is up to
 * four dropdowns, one under the other: include or exclude, where, what, and which one. ADR 0053.
 * @typedef {import('@weerax/schemas').WexTemplateCondition} Condition
 */

/** Every one of a type; no host's id is empty. */
const ALL = '';
const SEARCH_WAIT = 250;

/**
 * @param {Document} document @param {import('./admin-station-template-conditions.js').TemplateConditions} conditions
 * @param {{ others: (id: string) => Array<{ id: string, name: string }>, onDone: () => void }} site `others`: the other templates of its kind
 */
export function createTemplateConditionsPanel(document, conditions, { others, onDone }) {
  const element = document.createElement('div');
  element.className = 'wex-admin-form-tab-panel wex-admin-template-conditions';
  element.dataset.formTab = 'conditions';
  element.hidden = true;
  const intro = createShelfNote(document, 'Choose where on the website this template is shown.');
  const list = document.createElement('ol');
  list.className = 'wex-admin-template-conditions__list';
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'wex-button wex-button--small wex-button--neutral';
  add.textContent = 'Add Condition';
  const note = createShelfNote(document, '');
  note.setAttribute('role', 'status');
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'wex-button wex-button--small wex-button--primary';
  save.textContent = 'Save & Close';
  element.append(intro, list, add, note, save);

  let template = '';
  /** @type {Condition[]} */
  let rows = [];
  /** Publishes the template first, at its first Publish. @type {(() => Promise<boolean>) | null} */
  let publish = null;
  let busy = false;

  /** What is wrong with it, or who else is shown there. @param {Condition} condition @param {number} at */
  const problemOf = (condition, at) => {
    if (condition.where !== 'site' && !conditions.typeOf(condition)) return 'This website has no such place. Choose another.';
    const place = templateConditionPlace(condition);
    return rows.some((other, index) => index < at && templateConditionPlace(other) === place) ? 'This place is already chosen above.' : '';
  };
  const refresh = () => {
    add.disabled = busy || rows.length >= WEX_TEMPLATE_CONDITIONS_MAX;
    save.disabled = busy || rows.some((row, at) => problemOf(row, at) !== '');
  };
  /** @param {number} at @param {Condition} condition @param {number} field the dropdown that keeps the focus */
  const change = (at, condition, field) => {
    rows[at] = condition;
    note.textContent = '';
    draw();
    /** @type {HTMLElement | undefined} */ (list.children[at]?.querySelectorAll('[aria-haspopup="menu"]')[field])?.focus();
  };

  /** Which one: all of them, or one found by its name. @param {Exclude<Condition, { where: 'site' }>} condition @param {number} at @param {string} label */
  const itemSelect = (condition, at, label) => {
    const { item, ...every } = condition;
    /** @param {{ id: string, name: string } | null} chosen */
    const choose = (chosen) => change(at, chosen ? { ...every, item: chosen } : every, 3);
    const box = createSmallSelect(document, label, [{ code: ALL, name: 'All' }, ...(item ? [{ code: item.id, name: item.name }] : [])], item?.id ?? ALL,
      (code) => choose(code === ALL ? null : item ?? null));
    const menu = box.querySelector('[role="menu"]');
    if (!conditions.canSearch) {
      menu?.append(createShelfNote(document, 'A single one is chosen in the website’s own Studio.'));
      return box;
    }
    const field = document.createElement('label');
    field.className = 'wex-search-input wex-search-input--small';
    const input = document.createElement('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.placeholder = 'Search by name';
    input.setAttribute('aria-label', `Search ${conditions.typeOf(condition)?.name ?? ''}`);
    field.append(input);
    const results = document.createElement('div');
    results.className = 'wex-admin-template-conditions__results';
    const hint = createShelfNote(document, 'Type 1 or more letters.');
    hint.setAttribute('role', 'status');
    menu?.prepend(field);
    menu?.append(results, hint);
    let asked = 0;
    input.addEventListener('input', () => {
      const words = input.value.trim();
      asked += 1;
      const question = asked;
      results.replaceChildren();
      hint.textContent = words ? 'Searching…' : 'Type 1 or more letters.';
      if (!words) return;
      setTimeout(async () => {
        if (question !== asked) return;
        const found = await conditions.search(condition.type, words);
        // Only the answer to what is typed now.
        if (question !== asked) return;
        hint.textContent = found === null ? 'Could not search. Please try again.' : found.length ? '' : 'Nothing found.';
        results.replaceChildren(...(found ?? []).map((each) => {
          const pick = document.createElement('button');
          pick.type = 'button';
          pick.className = 'wex-dropdown-menu__item--small';
          pick.setAttribute('role', 'menuitemradio');
          pick.setAttribute('aria-checked', String(each.id === item?.id));
          pick.textContent = each.name;
          pick.addEventListener('click', () => choose(each));
          return pick;
        }));
        menu?.scrollIntoView({ block: 'nearest' });
      }, SEARCH_WAIT);
    });
    box.querySelector('[aria-haspopup="menu"]')?.addEventListener('click', () => { if (!menu?.hasAttribute('hidden')) input.focus(); });
    return box;
  };

  /** @param {Condition} condition @param {number} at */
  const rowOf = (condition, at) => {
    const row = document.createElement('li');
    row.className = 'wex-admin-template-conditions__row';
    const label = `Condition ${at + 1}`;
    row.setAttribute('aria-label', label);
    const head = document.createElement('div');
    head.className = 'wex-admin-template-conditions__head';
    const title = document.createElement('span');
    title.className = 'wex-type-navigation-small-semibold';
    title.textContent = label;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
    remove.setAttribute('aria-label', `Remove ${label.toLowerCase()}`);
    remove.append(createSystemIcon(document, 'x'));
    remove.addEventListener('click', () => { rows.splice(at, 1); note.textContent = ''; draw(); add.focus(); });
    head.append(title, remove);
    row.append(head, createSmallSelect(document, `${label}, use`, [{ code: 'include', name: 'Include' }, { code: 'exclude', name: 'Exclude' }], condition.use,
      (code) => change(at, { ...condition, use: code === 'exclude' ? 'exclude' : 'include' }, 0)));
    const places = conditions.places();
    const wheres = /** @type {const} */ (['site', 'archive', 'singular']).filter((where) => where === 'site' || places[where].length || where === condition.where);
    row.append(createSmallSelect(document, `${label}, where`, wheres.map((code) => ({ code, name: WHERE_NAMES[code] })), condition.where, (code) => {
      const where = code === 'archive' || code === 'singular' ? code : 'site';
      const type = where === 'site' ? undefined : places[where][0]?.types[0]?.code;
      change(at, where === 'site' || !type ? { use: condition.use, where: 'site' } : { use: condition.use, where, type }, 1);
    }));
    if (condition.where !== 'site') {
      const { where, type, use } = condition;
      const types = places[where].flatMap(({ title: group, types: each }) => each.map(({ code, name }) => ({ code, name, ...(group ? { group } : {}) })));
      const known = conditions.typeOf(condition);
      row.append(createSmallSelect(document, `${label}, what`, known ? types : [{ code: type, name: type }, ...types], type, (code) => change(at, { use, where, type: code }, 2)));
      if (known?.items) row.append(itemSelect(condition, at, `${label}, which one`));
    }
    const names = others(template);
    const shared = conditions.sharedWith(condition, names.map(({ id }) => id));
    const said = problemOf(condition, at) || (shared ? `${names.find(({ id }) => id === shared)?.name} is shown here too. The one saved last is used.` : '');
    if (said) row.append(createShelfNote(document, said));
    return row;
  };
  const draw = () => {
    list.replaceChildren(...rows.map(rowOf));
    refresh();
  };
  add.addEventListener('click', () => {
    rows.push(WHOLE_SITE);
    note.textContent = '';
    draw();
    /** @type {HTMLElement | null | undefined} */ (list.lastElementChild?.querySelector('[aria-haspopup="menu"]'))?.focus();
  });

  /** Publishes first where it was asked for: a host cannot keep the conditions of a template it does not have. */
  const submit = async () => {
    if (save.disabled) return;
    const [id, chosen] = [template, [...rows]];
    busy = true;
    refresh();
    note.textContent = '';
    const published = publish ? await publish() : true;
    const kept = published && await conditions.save(id, chosen);
    busy = false;
    // Another template may have been opened meanwhile.
    if (template !== id) return;
    refresh();
    if (kept) onDone();
    else note.textContent = !published ? 'Not published. Please try again.' : publish ? 'Published, but where it is shown is not saved. Please try again.' : 'Not saved. Please try again.';
  };
  save.addEventListener('click', () => { void submit(); });

  return {
    element, submit,
    /** The template whose first Publish waits for an answer here. @param {string} id */
    isAsking: (id) => !element.hidden && template === id && publish !== null,
    /** @param {string} id @param {(() => Promise<boolean>) | null} [first] publishes it, at its first Publish */
    async open(id, first = null) {
      [template, publish, rows] = [id, first, []];
      busy = true;
      note.textContent = '';
      draw();
      const read = await conditions.load();
      if (template !== id) return;
      busy = false;
      rows = read ? [...conditions.of(id)] : [];
      draw();
      if (read) return;
      note.textContent = 'Could not be read. Please go back and try again.';
      add.disabled = true;
      save.disabled = true;
    },
  };
}
