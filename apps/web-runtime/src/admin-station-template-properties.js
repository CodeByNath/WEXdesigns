import { registeredProperties, registeredSections } from './admin-station-element-registration.js';
import { IMAGE_SOURCE } from './business-logo.js';
import { createChoiceButtons, createPropertyControl, createSizeField } from './admin-station-property-controls.js';
import { createSection, namedRow, sectionDevices } from './admin-station-property-sections.js';
import { TEMPLATE_DEVICES } from './admin-station-template-devices.js';
import { isMainWrapper, templateElementType } from './admin-station-template-elements.js';
import { endTyping, trackPropertyChange, trackTyping } from './admin-station-template-history.js';
import { createLinkField, holdsLink } from './admin-station-template-link.js';
import { createImageContent, holdsImage, showsBusinessLogo } from './admin-station-template-media.js';
import { followedOnDevice, settingAttribute, valueOnDevice } from './admin-station-template-responsive.js';
import { choicesOnDevice, createHoverTextField, createTextField, holdsText } from './admin-station-template-text.js';

/**
 * An element's settings (Owner-directed, 25 December 2026). Which it has, their sections and their choices are the WEX
 * Element registration's (ADR 0046); the controls are the shared ones. A row has the name at the start and the control at the
 * end. The Main wrapper is a div, so it and every new Div have the same. A choice is kept on the element for the device it is
 * made on (`admin-station-template-responsive.js`), and `admin-station-template-properties.css` draws the shown device's from
 * its WEX token, `admin-station-template-text.css` a Text's.
 * @typedef {import('./admin-station-template-responsive.js').TemplateDevice} TemplateDevice
 * @typedef {import('./admin-station-element-registration.js').Property} Property
 * @typedef {import('@weerax/schemas').WexPropertyChoice} Choice
 * @typedef {{ current: () => TemplateDevice, choose: (device: TemplateDevice) => void }} Devices
 */

/** `property` with the business's added colours after its own choices. One that is gone, or could not be read, is still named
 * where it is chosen. @param {Property} property @param {ReadonlyArray<Choice>} added @param {string | null} value */
function withAdded(property, added, value) {
  if (!property.addedColours) return property;
  const choices = [...property.choices, ...added];
  if (value !== null && !choices.some(({ code }) => code === value)) choices.push({ code: value, name: 'Colour not found' });
  return { ...property, choices };
}

/** A size's row. What is typed in one go is one step back, as a Text's words.
 * @param {Document} document @param {Element} field @param {TemplateDevice} device @param {Property} property */
function sizeRow(document, field, device, property) {
  const { id, name, label = name, units = [], base = null, slideTo } = property;
  const attribute = settingAttribute(property, device);
  const { row } = namedRow(document, property, name);
  row.dataset.propertySize = '';
  const size = createSizeField(document, units, {
    label, value: field.getAttribute(attribute), otherwise: followedOnDevice(field, id, device) ?? base, slideTo,
    onType: (code) => trackTyping(field, attribute, code), onTyped: () => endTyping(field),
  });
  row.append(size.units, size.line);
  return row;
}

/** Whether a property does anything, with what is chosen for the one it needs and for that one's own.
 * @param {Element} field @param {Property} property @returns {boolean} */
function isNeeded(field, { needs }) {
  if (!needs) return true;
  const other = registeredProperties(templateElementType(field)).find(({ id }) => id === needs.id);
  return other !== undefined && field.getAttribute(settingAttribute(other, 'desktop')) === needs.code && isNeeded(field, other);
}

/** Whether it is in a Header that shrinks; what a Menu holds has a place in it instead. @param {Element} field */
function isInShrinking(field) {
  let around = field;
  while (!isMainWrapper(around)) {
    const next = around.parentElement;
    if (!next || next.getAttribute('data-template-element') === 'menu') return false;
    around = next;
  }
  const property = registeredProperties(templateElementType(around)).find(({ needs }) => needs?.id === 'scroll-shrink');
  return around !== field && isHeader(around) && property !== undefined && isNeeded(around, property);
}

/** @param {Element} field */
const isHeader = (field) => isMainWrapper(field) && field.parentElement?.getAttribute('data-template-kind') === 'header';

/** Whether a section has a meaning for this element. @param {Element} field @param {'header' | 'shrunk' | 'menu-entry' | 'held' | undefined} on */
const isMeant = (field, on) => !on || (on === 'header' ? isHeader(field) : on === 'shrunk' ? isInShrinking(field) : on === 'held' ? !isMainWrapper(field)
  : field.parentElement?.getAttribute('data-template-element') === 'menu');

/** A row, drawn again after each choice, and with it the others in `drawn` when the choice limits theirs. `state` gives the
 * control's value, what it follows and, where its choices are limited, those it has.
 * @param {Document} document @param {Element} field @param {Property} property @param {string} name @param {string} label
 * @param {string} attribute @param {() => { value: string | null, follows: string, choices?: Choice[] }} state
 * @param {Set<() => void>} drawn @param {ReadonlyArray<Choice>} [added] */
function propertyRow(document, field, property, name, label, attribute, state, drawn, added = []) {
  const { row, text } = namedRow(document, property, name);
  const draw = () => {
    const { value, follows, choices = property.choices } = state();
    row.hidden = !isNeeded(field, property);
    row.toggleAttribute('data-template-follows', follows !== '');
    row.replaceChildren(text, createPropertyControl(document, withAdded({ ...property, choices }, added, value), { label, value, follows, onChoose: (code) => {
      trackPropertyChange(field, attribute, code);
      if (property.id === IMAGE_SOURCE || property.choices.some(({ limits }) => limits) || registeredProperties(templateElementType(field)).some(({ needs }) => needs?.id === property.id)) drawn.forEach((each) => each());
      else draw();
      // The control is drawn again, so the focus goes on to the same place in it.
      const place = property.control === 'buttons' ? `[data-choice="${code ?? 'default'}"]` : 'button';
      /** @type {HTMLElement | null} */ (row.querySelector(place))?.focus();
    } }));
  };
  drawn.add(draw);
  draw();
  return row;
}

/** A property's rows: one, or one for each device when each is on its own. On Tablet and Mobile, one with no value of its own
 * shows the one it follows, in grey; Default follows again.
 * @param {Document} document @param {Element} field @param {TemplateDevice} device @param {Property} property
 * @param {ReadonlyArray<Choice>} added @param {Set<() => void>} drawn */
function propertyRows(document, field, device, property, added, drawn) {
  const { id, name, label = name, devices, choices } = property;
  if (property.control === 'size') return [sizeRow(document, field, device, property)];
  if (devices === 'separate') {
    return TEMPLATE_DEVICES.map(([each, , eachName]) => {
      const attribute = settingAttribute(property, each);
      return propertyRow(document, field, property, eachName, `${label} on ${eachName}`, attribute,
        () => ({ value: field.getAttribute(attribute), follows: '' }), drawn);
    });
  }
  if (devices === 'all') {
    const attribute = settingAttribute(property, device);
    return [propertyRow(document, field, property, name, label, attribute, () => ({ value: field.getAttribute(attribute), follows: '' }), drawn)];
  }
  return [propertyRow(document, field, property, name, label, settingAttribute(property, device), () => {
    // Nothing chosen on any device is followed from Desktop too.
    const { value, from } = valueOnDevice(field, id, device);
    const allowed = choicesOnDevice(field, property, device);
    // One its type does not have is not in effect.
    if (allowed.length < choices.length && !allowed.some(({ code }) => code === value)) return { value: null, follows: '', choices: allowed };
    return { value, follows: from === device ? '' : `, as on ${TEMPLATE_DEVICES.find(([key]) => key === from)?.[2]}`, choices: allowed };
  }, drawn, added)];
}

/** Whether the Hover side is in view; it stays so when the Editor is drawn again. */
let onHover = false;

/** A property's rows with, above them, Normal and Hover, which show its own rows or those of what replaces it under the pointer.
 * @param {Document} document @param {string} label @param {HTMLElement[]} normal @param {HTMLElement[]} hover */
function hoverRows(document, label, normal, hover) {
  const row = document.createElement('div');
  row.className = 'wex-admin-template-property';
  row.dataset.templateStates = '';
  const draw = () => {
    for (const each of normal) each.hidden = onHover;
    for (const each of hover) each.hidden = !onHover;
    row.replaceChildren(createChoiceButtons(document, `${label} state`, [{ code: 'normal', name: 'Normal' }, { code: 'hover', name: 'Hover' }],
      onHover ? 'hover' : 'normal', (code) => {
        onHover = code === 'hover';
        draw();
        /** @type {HTMLElement | null} */ (row.querySelector(`[data-choice="${code}"]`))?.focus();
      }));
  };
  draw();
  return [row, ...normal, ...hover];
}

/** The sections the element has in one of its tabs. The devices stand in the title of those that follow them.
 * @param {Document} document @param {Element} field @param {Devices} devices
 * @param {import('./admin-station-element-registration.js').ElementTab} tab @param {ReadonlyArray<Choice>} added the
 * business's added colours */
export function createTemplateProperties(document, field, devices, tab, added) {
  /** @type {Set<() => void>} */
  const drawn = new Set();
  // A Text's words or an Image's picture come first, in its first section.
  const content = tab !== 'settings' ? [] : holdsText(field) ? [createTextField(document, field), createHoverTextField(document, field)]
    : holdsImage(field) ? [createImageContent(document, field)] : [];
  // With the business's logo there is none to choose; the one chosen before is kept.
  if (holdsImage(field)) for (const each of content) {
    const draw = () => { each.hidden = showsBusinessLogo(field); };
    drawn.add(draw);
    draw();
  }
  // Its link comes after them; after an Icon's own icon or a Div's Element, which are properties.
  const link = tab === 'settings' && holdsLink(field) ? [createLinkField(document, field)] : [];
  /** @param {Property} property */
  const rows = (property) => propertyRows(document, field, devices.current(), property, added, drawn);
  const sections = registeredSections(templateElementType(field), tab).filter(({ on }) => isMeant(field, on));
  if (!sections.length) {
    const note = document.createElement('p');
    note.className = 'wex-admin-template-properties__none wex-type-body-small-regular';
    note.textContent = tab === 'advanced' ? 'This part has no advanced settings.' : 'Choose its Entry or its Panel in Layers to change how it looks.';
    return [note];
  }
  return sections.map(({ title, properties }, index) => {
    const settings = properties.filter(({ hoverOf }) => !hoverOf).flatMap((property) => {
      const hover = properties.find(({ hoverOf }) => hoverOf === property.id);
      return hover ? hoverRows(document, property.label ?? property.name, rows(property), rows(hover)) : rows(property);
    });
    const all = index > 0 ? settings : content.length ? [...content, ...link, ...settings] : [...settings.slice(0, 1), ...link, ...settings.slice(1)];
    const section = createSection(document, title, all, properties.some((property) => property.devices === 'follow') ? sectionDevices(document, title, devices) : undefined);
    if (!properties.some(({ needs }) => needs)) return section;
    // Drawn after its rows: one that has nothing to offer is left out.
    const draw = () => { section.hidden = !properties.some((property) => isNeeded(field, property)); };
    drawn.add(draw);
    draw();
    return section;
  });
}
