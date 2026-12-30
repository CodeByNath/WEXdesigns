/**
 * The WEX Element registration (`wex-element-registration@1`, ADR 0046; Owner-approved, 26 December 2026): the one list of
 * the elements, their properties and what may be chosen. A property is registered once and an element names those it has. The
 * choices are WEX tokens by name, never by value; without a token a choice is None, or the browser's own word.
 */

/** @param {string} code @param {string} name @param {string} [token] @param {string} [icon] */
const choice = (code, name, token, icon) => ({ code, name, ...(token ? { token } : {}), ...(icon ? { icon } : {}) });

/** 0, then every spacing token (`spacing.css`). None and 0 take away on a smaller device what a wider one has. */
const spaces = [choice('0', '0'), ...['2', '4', '8', '12', '16', '24', '32', '40', '48', '64'].map((size) => choice(size, size, `--wex-space-${size}`))];

/** The two layout widths (`layout.css`), named as the Foundation's Break Points. */
const widths = [
  choice('full', 'Full width'),
  choice('1440', 'Wide Desktop 1440', '--wex-layout-max-wide'),
  choice('1200', 'Laptop 1200', '--wex-layout-max-laptop'),
];

/** The 18 root colours, each family of three together, named as on the Foundation page. */
const colours = [
  ['accent', 'Accent 1'], ['accent-dark', 'Accent 2'], ['accent-light', 'Accent 3'],
  ['black', 'Black'], ['dark', 'Dark'], ['dark-grey', 'Dark Grey'],
  ['white', 'White'], ['light', 'Light'], ['light-grey', 'Light Grey'],
  ['yellow', 'Warning 1'], ['yellow-dark', 'Warning 2'], ['yellow-light', 'Warning 3'],
  ['green', 'Success 1'], ['green-dark', 'Success 2'], ['green-light', 'Success 3'],
  ['red', 'Error 1'], ['red-dark', 'Error 2'], ['red-light', 'Error 3'],
].map(([code, name]) => choice(code, name, `--wex-color-${code}`));

/** The Foundation's type sets (`typography/`), named as on the Foundation page, each with the weights it has. One sets the size,
 * line height, letter spacing and primary weight together; its token here is its size. */
const types = [
  ['heading', 'Heading', ['light', 'regular', 'semibold']], ['title', 'Title', ['light', 'regular', 'semibold']],
  ['navigation', 'Navigation', ['semibold']], ['body', 'Body', ['light', 'regular']],
].flatMap(([set, name, weight]) => [['large', 'Large'], ['default', 'Default'], ['small', 'Small']].map(([tier, tierName]) =>
  ({ ...choice(`${set}-${tier}`, `${name} ${tierName}`, `--wex-type-${set}-${tier}-font-size`), limits: { weight } })));

/** The Studio's own outline icons (Heroicons, `admin-station-system-icons.js`), each named after its code. */
const icons = [
  'adjustments-horizontal', 'alignment-center', 'alignment-justify', 'alignment-left', 'alignment-right', 'arrow-left',
  'arrow-right', 'bars-3', 'calendar', 'cart', 'check', 'chevron-down', 'chevron-left', 'chevron-right', 'clock', 'columns',
  'computer-desktop', 'device-phone-mobile', 'device-tablet', 'eye-dropper', 'filter', 'layers', 'link', 'list',
  'pencil-square', 'photo', 'plus', 'position-center', 'position-end', 'position-start', 'position-stretch',
  'presentation-chart-bar', 'row-down', 'row-reverse', 'row-up', 'square-2-stack', 'star', 'table', 'tag', 'tool', 'trash',
  'tv', 'user', 'user-group', 'x',
].map((code) => choice(code, code.charAt(0).toUpperCase() + code.slice(1).replaceAll('-', ' '), undefined, code));

const radii = [
  choice('none', 'None'), choice('small', '4', '--wex-radius-small'),
  choice('default-8', '8', '--wex-radius-default'), choice('large', '12', '--wex-radius-large'),
  // Owner-approved, 29 December 2026: the Header's full pill is also an element Radius choice (ADR 0046).
  choice('round', 'Round'),
];
const shadows = [
  choice('none', 'None'), choice('light', 'Light', '--wex-shadow-light'),
  choice('medium', 'Medium', '--wex-shadow-default'), choice('dark', 'Dark', '--wex-shadow-dark'),
];

/** @param {string} id @param {string} name @param {string} [after] the switch it does nothing without */
const scrollSwitch = (id, name, after) => ({ id, family: 'layout', name, label: `${name} on scroll`, control: 'switch', devices: 'all', base: 'off',
  ...(after ? { needs: { id: after, code: 'on' } } : {}), choices: [choice('on', 'On'), choice('off', 'Off')] });
const shrunk = { needs: { id: 'scroll-shrink', code: 'on' } };

/** @param {string} token @param {string[]} sizes */
const scale = (token, sizes) => sizes.map((size) => choice(size, size, `--wex-type-${token}-${size}`));

/** How pages stand in the full screen menu (ADR 0062). */
const pages = [choice('list', 'List'), choice('small', 'Small pictures'), choice('large', 'Large pictures'), choice('side', 'Pictures beside words')];

const properties = [
  // What the element is on the page, for browsers, search and screen readers. The tags and their order are the Owner's list.
  { id: 'tag', family: 'element', name: 'Element', control: 'dropdown', devices: 'all',
    choices: [...['div', 'header', 'footer', 'main', 'article', 'section', 'aside', 'nav'].map((tag) => choice(tag, tag)), choice('a', 'a (link)')] },
  { id: 'width', family: 'layout', name: 'Width', control: 'dropdown', devices: 'follow', choices: widths },
  // The element keeps its width and background; only what it holds is kept to this, in the middle.
  { id: 'content-width', family: 'layout', name: 'Content width', control: 'dropdown', devices: 'follow', choices: widths },
  { id: 'padding', family: 'spacing', name: 'Padding', control: 'dropdown', devices: 'follow', choices: spaces },
  { id: 'padding-inline', family: 'spacing', name: 'Side padding', label: 'Left and right padding', control: 'dropdown', devices: 'follow', choices: spaces },
  { id: 'overflow', family: 'layout', name: 'Overflow', control: 'dropdown', devices: 'follow',
    choices: [choice('visible', 'Visible'), choice('hidden', 'Hidden'), choice('scroll', 'Scroll'), choice('auto', 'Auto')] },
  // How the elements it holds are laid out: the browser's own flexbox. Without a Direction they stand one under the other.
  { id: 'direction', family: 'layout', name: 'Direction', control: 'buttons', devices: 'follow', choices: [
    choice('row', 'Side by side', undefined, 'arrow-right'), choice('column', 'Stacked', undefined, 'row-down'),
    choice('row-reverse', 'Side by side, reversed', undefined, 'arrow-left'), choice('column-reverse', 'Stacked, reversed', undefined, 'row-up'),
  ] },
  { id: 'justify', family: 'layout', name: 'Justify', control: 'dropdown', devices: 'follow', choices: [
    choice('start', 'Start'), choice('center', 'Centre'), choice('end', 'End'),
    choice('space-between', 'Space between'), choice('space-around', 'Space around'), choice('space-evenly', 'Space evenly'),
  ] },
  { id: 'align', family: 'layout', name: 'Align', control: 'dropdown', devices: 'follow',
    choices: [choice('start', 'Start'), choice('center', 'Centre'), choice('end', 'End'), choice('stretch', 'Stretch')] },
  { id: 'wrap', family: 'layout', name: 'Wrap', control: 'buttons', devices: 'follow', choices: [choice('no-wrap', 'No wrap'), choice('wrap', 'Wrap')] },
  { id: 'column-gap', family: 'spacing', name: 'Column gap', control: 'dropdown', devices: 'follow', choices: spaces },
  { id: 'row-gap', family: 'spacing', name: 'Row gap', control: 'dropdown', devices: 'follow', choices: spaces },
  { id: 'background', family: 'colour', name: 'Background', control: 'dropdown', devices: 'follow', addedColours: true, choices: colours },
  // The Foundation's middle radius and shadow are called Default, so they are told apart from nothing chosen.
  { id: 'radius', family: 'geometry', name: 'Radius', control: 'buttons', devices: 'follow', choices: radii },
  { id: 'shadow', family: 'shadow', name: 'Shadow', control: 'dropdown', devices: 'follow', choices: shadows },
  { id: 'border', family: 'geometry', name: 'Width', label: 'Border width', control: 'buttons', devices: 'follow',
    choices: [choice('none', 'None'), choice('1', '1px', '--wex-border-width-default')] },
  { id: 'border-color', family: 'colour', name: 'Colour', label: 'Border colour', control: 'dropdown', devices: 'follow', addedColours: true,
    choices: [['subtle', 'Subtle'], ['primary', 'Primary'], ['strong', 'Strong'], ['interactive', 'Interactive']]
      .map(([code, name]) => choice(code, name, `--wex-color-border-${code}`)) },
  // Text: one element that becomes any of the Foundation's types, whose values can then be changed (Owner-directed, 26 December 2026).
  { id: 'type', family: 'typography', name: 'Type', control: 'dropdown', devices: 'follow', base: 'heading-large', choices: types },
  { id: 'size', family: 'typography', name: 'Size', control: 'dropdown', devices: 'follow',
    choices: scale('size', ['12', '14', '16', '18', '20', '24', '28', '32', '36', '42', '48', '54', '60', '68', '76', '84', '92']) },
  { id: 'weight', family: 'typography', name: 'Weight', control: 'dropdown', devices: 'follow',
    choices: [['light', 'Light'], ['regular', 'Regular'], ['semibold', 'SemiBold']].map(([code, name]) => choice(code, name, `--wex-type-weight-${code}`)) },
  { id: 'style', family: 'typography', name: 'Style', control: 'buttons', devices: 'follow',
    choices: [choice('normal', 'Normal', '--wex-type-style-normal'), choice('italic', 'Italic', '--wex-type-style-italic')] },
  { id: 'line-height', family: 'typography', name: 'Line height', control: 'dropdown', devices: 'follow',
    choices: scale('line-height', ['16', '18', '20', '22', '24', '26', '28', '30', '32', '36', '40', '44', '48', '50', '52', '56', '60', '64', '72', '80', '88', '96']) },
  { id: 'text-align', family: 'typography', name: 'Align', label: 'Text align', control: 'buttons', devices: 'follow', choices: [
    choice('start', 'Left', undefined, 'alignment-left'), choice('center', 'Centre', undefined, 'alignment-center'),
    choice('end', 'Right', undefined, 'alignment-right'), choice('justify', 'Justify', undefined, 'alignment-justify'),
  ] },
  { id: 'text-color', family: 'colour', name: 'Colour', label: 'Text colour', control: 'dropdown', devices: 'follow', addedColours: true, choices: colours },
  // Image and Icon (Owner-directed, 26 December 2026). An Image's width and height are typed, with none to begin with. A shape has no WEX token: it is the browser's own aspect ratio.
  // Where its picture is from (ADR 0060): one chosen for it, or the business's own logo, which the host gives.
  { id: 'image-source', family: 'element', name: 'Source', label: 'Image source', control: 'dropdown', devices: 'all', base: 'chosen',
    choices: [choice('chosen', 'Chosen image'), choice('business-logo', 'Business logo')] },
  { id: 'image-width', family: 'layout', name: 'Width', label: 'Image width', control: 'size', devices: 'follow', units: ['px', 'pct'], choices: [] },
  { id: 'image-height', family: 'layout', name: 'Height', label: 'Image height', control: 'size', devices: 'follow', units: ['px'], choices: [] },
  { id: 'shape', family: 'layout', name: 'Shape', control: 'dropdown', devices: 'follow',
    choices: [choice('original', 'Original'), choice('1-1', '1:1'), choice('4-3', '4:3'), choice('16-9', '16:9')] },
  { id: 'fit', family: 'layout', name: 'Fit', control: 'buttons', devices: 'follow', choices: [choice('cover', 'Cover'), choice('contain', 'Contain')] },
  // Its settings look as an Image's (Owner-directed, 26 December 2026): chosen from a wide preview, its size and turn typed or slid.
  { id: 'icon', family: 'element', name: 'Choose icon', label: 'Icon', control: 'preview', devices: 'all', base: 'star', choices: icons },
  { id: 'icon-size', family: 'geometry', name: 'Size', label: 'Icon size', control: 'size', devices: 'follow', base: '24px', units: ['px'], slideTo: 300, choices: [] },
  { id: 'icon-rotate', family: 'geometry', name: 'Rotate', label: 'Icon rotation', control: 'size', devices: 'follow', units: ['deg'], choices: [] },
  // What it does while it, or the button it is in, is pointed at (ADR 0061; Owner, 30 December 2026): it turns up like a cube to a calendar with a check
  // mark.
  { id: 'icon-hover', family: 'element', name: 'On hover', label: 'What an icon does when pointed at', control: 'dropdown', devices: 'all', base: 'none',
    choices: [choice('none', 'None'), choice('cube-check', 'Cube to checked calendar')] },
  // A Div, as a button, fills with a bubble while it is pointed at, which bursts when it is clicked (ADR 0061; Owner, 30 December 2026).
  { id: 'hover-bubble', family: 'element', name: 'Bubble', label: 'Fills with a bubble when pointed at', control: 'switch', devices: 'all', base: 'off', choices: [choice('on', 'On'), choice('off', 'Off')] },
  { id: 'icon-align', family: 'layout', name: 'Align', label: 'Icon align', control: 'buttons', devices: 'follow', choices: [
    choice('start', 'Left', undefined, 'alignment-left'), choice('center', 'Centre', undefined, 'alignment-center'),
    choice('end', 'Right', undefined, 'alignment-right'),
  ] },
  { id: 'icon-color', family: 'colour', name: 'Colour', label: 'Icon colour', control: 'dropdown', devices: 'follow', addedColours: true, choices: colours },
  { id: 'icon-hover-color', family: 'colour', name: 'Colour', label: 'Icon colour on hover', control: 'dropdown', devices: 'follow', addedColours: true, hoverOf: 'icon-color', choices: colours },
  // How a Menu is shown on a device (ADR 0055): its entries beside one another, or behind the menu button. With nothing chosen, a row.
  { id: 'menu-as', family: 'layout', name: 'Shown as', label: 'Menu shown as', control: 'buttons', devices: 'follow', choices: [
    choice('row', 'Row'), choice('button', 'Button'), choice('both', 'Both'),
  ] },
  // What the row does while an entry of it is pointed at (Owner, 30 December 2026): a line is drawn under it, and the others are faint.
  { id: 'menu-row-hover', family: 'layout', name: 'Row hover', label: 'What the row does when pointed at', control: 'dropdown', devices: 'all', base: 'none',
    choices: [choice('none', 'None'), choice('underline', 'Underline, others fade')] },
  { id: 'menu-icon', family: 'element', name: 'Icon', label: 'Menu button icon', control: 'buttons', devices: 'all',
    choices: [choice('bars-3', 'Lines', undefined, 'bars-3'), choice('plus', 'Plus', undefined, 'plus'), choice('bars-2-plus', 'Two lines, Plus when shrunk', undefined, 'bars-2')] },
  // The word Menu before the button's icon, but not once its Header has shrunk (ADR 0057; Owner, 30 December 2026).
  { id: 'menu-label', family: 'element', name: 'Label', label: 'The word Menu beside the button', control: 'switch', devices: 'all', base: 'off', choices: [choice('on', 'On'), choice('off', 'Off')] },
  // Where an entry stands while its Menu is shown as Both, or is in a Header that has shrunk. With nothing chosen, in the row.
  // Both is in the row at the top of the page and behind the button, and only behind it once shrunk (Owner, 30 December 2026).
  { id: 'menu-place', family: 'layout', name: 'Place', label: 'Place in the menu', control: 'buttons', devices: 'follow',
    choices: [choice('row', 'In the row'), choice('button', 'Behind plus'), choice('both', 'Both'), choice('more', 'Only in More')] },
  // The entries over the whole screen, in groups, opened by More at the end of what is behind the button (ADR 0058; Owner-approved, 28
  // December 2026). Highlight is its headings and its chosen tab.
  { id: 'menu-more', family: 'layout', name: 'Full screen menu', control: 'switch', devices: 'all', base: 'off', choices: [choice('on', 'On'), choice('off', 'Off')] },
  { id: 'full-color', family: 'colour', name: 'Highlight', label: 'Highlight in the full screen menu', control: 'dropdown', devices: 'follow', addedColours: true, needs: { id: 'menu-more', code: 'on' }, choices: colours },
  // Whether the menu button opens that at once, at the top of the page (ADR 0058; Owner, 31 December 2026). Once its Header has shrunk it opens what is behind it.
  { id: 'menu-opens', family: 'layout', name: 'Button opens', label: 'What the menu button opens', control: 'buttons', devices: 'all', needs: { id: 'menu-more', code: 'on' }, base: 'behind',
    choices: [choice('behind', 'What is behind it'), choice('full', 'Full screen menu')] },
  // What the button opens (ADR 0059; Owner-approved, 28 December 2026): the entries under one another, or each entry's picture over its words, side
  // by side, as a link. A Dropdown's panel is then only in the full screen menu, so it needs that.
  { id: 'menu-behind', family: 'layout', name: 'Behind button', label: 'What is behind the button', control: 'buttons', devices: 'all', needs: { id: 'menu-more', code: 'on' },
    choices: [choice('list', 'List'), choice('pictures', 'Pictures')] },
  // What a picture there does when it is pointed at (Owner, 29 December 2026): a water bubble rises from its words over it, and bursts when it is clicked.
  { id: 'menu-hover', family: 'layout', name: 'Picture hover', label: 'What a picture does when pointed at', control: 'buttons', devices: 'all', needs: { id: 'menu-behind', code: 'pictures' }, base: 'none',
    choices: [choice('none', 'None'), choice('bubble', 'Bubble')] },
  // What of a Dropdown's entry opens its panel: all of it, or only the icon at its end, and the rest is a link: a split button.
  // Only in More: in a row it is just a link, without that icon, and its panel is in the full screen menu alone (ADR 0058; Owner, 30 December 2026).
  // Below the Header: the same, but its pages are also cards over the whole width right below the Header (ADR 0063; Owner, 31 December 2026).
  { id: 'dropdown-opens', family: 'layout', name: 'Opens by', label: 'Dropdown opens by', control: 'buttons', devices: 'all',
    choices: [choice('entry', 'Whole entry'), choice('arrow', 'Arrow only'), choice('more', 'Only in More'), choice('below', 'Below the Header')] },
  // How a Dropdown's pages stand in the full screen menu (ADR 0062; Owner-approved, 30 December 2026): under one another, or each as its picture and words,
  // four small ones beside one another, two large ones, or two with the words beside the picture. Elsewhere they stand as before.
  { id: 'panel-pages', family: 'layout', name: 'Pages', label: 'Pages in the full screen menu', control: 'buttons', devices: 'all',
    choices: pages },
  // The same for what is no Dropdown (ADR 0062; Owner, 31 December 2026): Intro is what a Menu has before its first Dropdown, Other is the rest.
  { id: 'menu-intro-pages', family: 'layout', name: 'Intro pages', label: 'Pages of Intro in the full screen menu', control: 'buttons', devices: 'all', needs: { id: 'menu-more', code: 'on' }, choices: pages },
  { id: 'menu-other-pages', family: 'layout', name: 'Other pages', label: 'Pages of Other in the full screen menu', control: 'buttons', devices: 'all', needs: { id: 'menu-more', code: 'on' }, choices: pages },
  // What the last group is called, on its tab and its heading (ADR 0058; Owner, 31 December 2026).
  { id: 'menu-other-name', family: 'element', name: 'Other is called', label: 'What the last group is called', control: 'buttons', devices: 'all', needs: { id: 'menu-more', code: 'on' }, base: 'other',
    choices: [choice('other', 'Other'), choice('contact', 'Contact')] },
  // What a Header does while the page is scrolled (ADR 0057; Owner-approved, 28 December 2026), and how it looks once it has shrunk.
  scrollSwitch('scroll-stay', 'Stay on screen'), scrollSwitch('scroll-shrink', 'Shrink', 'scroll-stay'),
  scrollSwitch('scroll-bottom', 'Move to the bottom', 'scroll-stay'), scrollSwitch('scroll-hide', 'Hide at the footer', 'scroll-stay'),
  { id: 'small-background', family: 'colour', name: 'Background', label: 'Background when shrunk', control: 'dropdown', devices: 'follow', addedColours: true, ...shrunk, choices: colours },
  { id: 'small-radius', family: 'geometry', name: 'Radius', label: 'Radius when shrunk', control: 'buttons', devices: 'follow', ...shrunk, choices: radii.slice(1) },
  { id: 'small-shadow', family: 'shadow', name: 'Shadow', label: 'Shadow when shrunk', control: 'dropdown', devices: 'follow', ...shrunk, choices: shadows },
  // Only its left and right (Owner, 29 December 2026): round ends need more there. Its top and bottom stay the Header's Padding.
  { id: 'small-padding', family: 'spacing', name: 'Side padding', label: 'Side padding when shrunk', control: 'dropdown', devices: 'follow', ...shrunk, choices: spaces },
  // Whether what a Header holds is still there once it has shrunk (ADR 0058): the letters beside a logo are not, say.
  { id: 'small-show', family: 'visibility', name: 'Show', label: 'Show when shrunk', control: 'switch', devices: 'all', base: 'on', choices: [choice('on', 'On'), choice('off', 'Off')] },
  // How the element sits among the others in the one around it (Owner-directed, 26 December 2026): the browser's own flexbox, so
  // no tokens. None takes away what a wider device has.
  { id: 'align-self', family: 'layout', name: 'Align self', control: 'buttons', devices: 'follow', choices: [
    choice('start', 'Start', undefined, 'position-start'), choice('center', 'Centre', undefined, 'position-center'),
    choice('end', 'End', undefined, 'position-end'), choice('stretch', 'Stretch', undefined, 'position-stretch'),
  ] },
  { id: 'flex-size', family: 'layout', name: 'Size', label: 'Size beside others', control: 'buttons', devices: 'follow',
    choices: [choice('none', 'None'), choice('grow', 'Grow'), choice('shrink', 'Shrink')] },
  { id: 'order', family: 'layout', name: 'Order', control: 'buttons', devices: 'follow',
    choices: [choice('none', 'None'), choice('first', 'First'), choice('last', 'Last')] },
  { id: 'visibility', family: 'visibility', name: 'Visibility', control: 'switch', devices: 'separate',
    choices: [choice('show', 'On'), choice('hide', 'Off')] },
];

/** What every element has in Advanced, whatever it is. */
const shared = [
  { tab: 'advanced', title: 'Layout', properties: ['align-self', 'flex-size', 'order'] },
  { tab: 'advanced', title: 'Visibility', properties: ['visibility'] },
];

/** What an element also has while a Menu holds it, and while a Header that shrinks does. */
const entry = [
  { tab: 'advanced', title: 'In the menu', on: 'menu-entry', properties: ['menu-place'] },
  { tab: 'advanced', title: 'When shrunk', on: 'shrunk', properties: ['small-show'] },
  ...shared,
];

/** What an element that holds others has for them and for itself: a Div's own, less its page tag and widths. */
const holder = [
  { tab: 'settings', title: 'Items', properties: ['direction', 'justify', 'align', 'wrap', 'column-gap', 'row-gap'] },
  { tab: 'settings', title: 'Appearance', properties: ['background', 'radius', 'shadow'] },
  { tab: 'settings', title: 'Border', properties: ['border', 'border-color'] },
];

/** Div is what a template's Main wrapper is too. A Menu holds the entries once, for every device; a Dropdown is one entry and the panel it
 * opens, one level only (ADR 0055). */
const elements = [
  { type: 'div', name: 'Div', children: ['div', 'text', 'image', 'icon', 'menu', 'dropdown'], link: true, sections: [
    { tab: 'settings', title: 'Content', properties: ['tag', 'width', 'content-width', 'padding', 'padding-inline', 'overflow'] },
    ...holder,
    { tab: 'settings', title: 'On hover', on: 'held', properties: ['hover-bubble'] },
    { tab: 'advanced', title: 'On scroll', on: 'header', properties: ['scroll-stay', 'scroll-shrink', 'scroll-bottom', 'scroll-hide'] },
    { tab: 'advanced', title: 'When shrunk', on: 'header', properties: ['small-background', 'small-radius', 'small-shadow', 'small-padding'] },
    ...entry,
  ] },
  { type: 'text', name: 'Text', children: [], content: 'text', link: true, sections: [
    { tab: 'settings', title: 'Content', properties: ['type'] },
    { tab: 'settings', title: 'Typography', properties: ['size', 'weight', 'style', 'line-height', 'text-align'] },
    { tab: 'settings', title: 'Appearance', properties: ['text-color'] },
    ...entry,
  ] },
  { type: 'image', name: 'Image', children: [], content: 'image', link: true, sections: [
    { tab: 'settings', title: 'Content', properties: ['image-source', 'image-width', 'image-height', 'shape', 'fit'] },
    { tab: 'settings', title: 'Appearance', properties: ['radius', 'shadow'] },
    { tab: 'settings', title: 'Border', properties: ['border', 'border-color'] },
    ...entry,
  ] },
  { type: 'icon', name: 'Icon', children: [], link: true, sections: [
    { tab: 'settings', title: 'Content', properties: ['icon', 'icon-align', 'icon-size', 'icon-rotate', 'icon-hover'] },
    { tab: 'settings', title: 'Appearance', properties: ['icon-color', 'icon-hover-color', 'background', 'padding', 'radius'] },
    ...entry,
  ] },
  { type: 'menu', name: 'Menu', children: ['div', 'text', 'image', 'icon', 'dropdown'], nests: false,
    starts: { settings: {
      desktop: { direction: 'row', align: 'center', 'column-gap': '24', 'row-gap': '8' },
      tablet: { 'menu-as': 'button', direction: 'column', align: 'stretch', padding: '16', background: 'white' },
    } },
    sections: [
      { tab: 'settings', title: 'Content', properties: ['menu-as', 'menu-row-hover', 'padding'] },
      { tab: 'settings', title: 'Menu button', properties: ['menu-icon', 'menu-label', 'icon-color'] },
      { tab: 'settings', title: 'Full screen', properties: ['menu-more', 'menu-opens', 'full-color', 'menu-intro-pages', 'menu-other-pages', 'menu-other-name', 'menu-behind', 'menu-hover'] },
      ...holder,
      ...shared,
    ] },
  { type: 'dropdown', name: 'Dropdown', children: [], parts: ['dropdown-entry', 'dropdown-panel'], nests: false, link: true,
    sections: [{ tab: 'settings', title: 'Content', properties: ['dropdown-opens'] }, ...entry] },
  { type: 'dropdown-entry', name: 'Entry', children: ['text', 'image', 'icon'],
    starts: { settings: { desktop: { direction: 'row', align: 'center', 'column-gap': '4' } }, children: [
      { type: 'text', settings: { desktop: { type: 'navigation-small' } } },
      { type: 'icon', settings: { all: { icon: 'chevron-down' }, desktop: { 'icon-size': '16px' } } },
    ] },
    sections: [{ tab: 'settings', title: 'Content', properties: ['padding'] }, ...holder] },
  { type: 'dropdown-panel', name: 'Panel', children: ['div', 'text', 'image', 'icon'],
    starts: { settings: { desktop: { background: 'white', padding: '16', 'row-gap': '12' } } },
    sections: [{ tab: 'settings', title: 'Content', properties: ['padding'] }, { tab: 'settings', title: 'Full screen menu', properties: ['panel-pages'] }, ...holder] },
];

/** What a business may give defaults of its own on the Foundation page (ADR 0050): each type, the space in a Main wrapper and in a
 * Div, and the space between the elements they hold. An id is kept in the business's profile, so it is never renamed. */
const foundation = [
  ...types.map(({ code, name }) => ({ id: code, name, fixed: { type: code }, properties: ['size', 'weight', 'style', 'line-height'] })),
  { id: 'main-wrapper', name: 'Main wrapper', properties: ['padding'] },
  { id: 'div', name: 'Div', properties: ['padding'] },
  { id: 'items', name: 'Items', properties: ['column-gap', 'row-gap'] },
];

export const elementRegistration = Object.freeze({ schema: 'wex-element-registration@1', properties, elements, foundation });
