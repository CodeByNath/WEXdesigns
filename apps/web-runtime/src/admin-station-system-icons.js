const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const OUTLINE_STROKE_WIDTH = '1.5';

/** @typedef {'list' | 'table' | 'columns' | 'filter' | 'plus' | 'user' | 'x' | 'chevron-down' | 'chevron-left' | 'chevron-right' | 'calendar' | 'calendar-check' | 'clock' | 'tag' | 'document' | 'layers' | 'folder' | 'sitemap' | 'tool' | 'cart' | 'user-group' | 'presentation-chart-bar' | 'pencil-square' | 'position-start' | 'position-center' | 'position-end' | 'position-stretch' | 'alignment-left' | 'alignment-center' | 'alignment-right' | 'alignment-justify' | 'row-up' | 'row-down' | 'arrow-right' | 'arrow-left' | 'row-reverse' | 'adjustments-horizontal' | 'link' | 'eye' | 'eye-dropper' | 'square-2-stack' | 'check' | 'tv' | 'computer-desktop' | 'device-tablet' | 'device-phone-mobile' | 'trash' | 'photo' | 'star' | 'move' | 'bars-3' | 'bars-2'} SystemIconName */

/* Heroicons 24/outline system glyphs, MIT License, Copyright Tailwind Labs. */
/** @type {Record<SystemIconName, ReadonlyArray<readonly [string, Readonly<Record<string, string>>]>>} */
const systemIconShapes = {
  'bars-3': [['path', { d: 'M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5' }]],
  // Owner, 29 December 2026: two lines, using the existing hamburger's outer strokes and unchanged outline treatment.
  'bars-2': [['path', { d: 'M3.75 6.75h16.5M3.75 17.25h16.5' }]],
  photo: [['path', { d: 'M2.25 15.75l5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 20.25h16.5a1.5 1.5 0 0 0 1.5-1.5V5.25a1.5 1.5 0 0 0-1.5-1.5H3.75a1.5 1.5 0 0 0-1.5 1.5v13.5a1.5 1.5 0 0 0 1.5 1.5ZM15.75 8.25h.008v.008h-.008V8.25Z' }]],
  star: [['path', { d: 'm11.48 3.499-2.125 6.54H2.478a.55.55 0 0 0-.324.995l5.564 4.043-2.125 6.54a.55.55 0 0 0 .847.615L12 18.189l5.56 4.043a.55.55 0 0 0 .847-.615l-2.125-6.54 5.564-4.043a.55.55 0 0 0-.324-.995h-6.877l-2.125-6.54a.55.55 0 0 0-1.04 0Z' }]],
  trash: [['path', { d: 'm14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0' }]],
  tv: [['path', { d: 'M6 20.25h12m-7.5-3v3m3-3v3m-10.125-3h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125Z' }]],
  'computer-desktop': [['path', { d: 'M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25' }]],
  'device-tablet': [['path', { d: 'M10.5 19.5h3m-6.75 2.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-15a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 4.5v15a2.25 2.25 0 0 0 2.25 2.25Z' }]],
  'device-phone-mobile': [['path', { d: 'M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3' }]],
  eye: [['path', { d: 'M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z' }], ['path', { d: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z' }]],
  'eye-dropper': [['path', { d: 'm15 11.25 1.5 1.5.75-.75V8.758l2.276-.61a3 3 0 1 0-3.675-3.675l-.61 2.277H12l-.75.75 1.5 1.5M15 11.25l-8.47 8.47c-.34.34-.8.53-1.28.53s-.94.19-1.28.53l-.97.97-.75-.75.97-.97c.34-.34.53-.8.53-1.28s.19-.94.53-1.28L12.75 9M15 11.25 12.75 9' }]],
  check: [['path', { d: 'm4.5 12.75 6 6 9-13.5' }]],
  'square-2-stack': [['path', { d: 'M16.5 8.25V6a2.25 2.25 0 0 0-2.25-2.25H6A2.25 2.25 0 0 0 3.75 6v8.25A2.25 2.25 0 0 0 6 16.5h2.25m8.25-8.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-7.5A2.25 2.25 0 0 1 8.25 18v-1.5m8.25-8.25h-6a2.25 2.25 0 0 0-2.25 2.25v6' }]],
  'row-up': [['path', { d: 'M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18' }]],
  'row-down': [['path', { d: 'M19.5 13.5 12 21m0 0-7.5-7.5M12 21V3' }]],
  'arrow-right': [['path', { d: 'M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3' }]],
  'arrow-left': [['path', { d: 'M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18' }]],
  'row-reverse': [['path', { d: 'M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5' }]],
  'position-start': [['path', { d: 'M4.5 3.75v16.5M19.5 12H9m3.75-3.75L9 12l3.75 3.75' }]],
  'position-center': [['path', { d: 'M12 3.75v16.5M3 12h5.25m-2.25-2.25L8.25 12 6 14.25M21 12h-5.25M18 9.75 15.75 12 18 14.25' }]],
  'position-end': [['path', { d: 'M19.5 3.75v16.5M4.5 12H15m-3.75-3.75L15 12l-3.75 3.75' }]],
  'position-stretch': [['path', { d: 'M3.75 3.75v16.5M20.25 3.75v16.5M9.75 12H5.25m2.25-2.25L5.25 12l2.25 2.25m6.75-2.25h4.5m-2.25-2.25L18.75 12l-2.25 2.25' }]],
  'alignment-left': [['path', { d: 'M3.75 6h16.5M3.75 10h10.5M3.75 14h16.5M3.75 18h10.5' }]],
  'alignment-center': [['path', { d: 'M3.75 6h16.5M6.75 10h10.5M3.75 14h16.5M6.75 18h10.5' }]],
  'alignment-right': [['path', { d: 'M3.75 6h16.5M9.75 10h10.5M3.75 14h16.5M9.75 18h10.5' }]],
  'alignment-justify': [['path', { d: 'M3.75 6h16.5M3.75 10h16.5M3.75 14h16.5M3.75 18h16.5' }]],
  'adjustments-horizontal': [['path', { d: 'M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75' }]],
  link: [['path', { d: 'M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244' }]],
  'pencil-square': [
    ['path', { d: 'm16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125M18 14.25v4.875A3.375 3.375 0 0 1 14.625 22.5h-9.75A3.375 3.375 0 0 1 1.5 19.125v-9.75A3.375 3.375 0 0 1 4.875 6H9.75' }],
  ],
  list: [
    ['path', { d: 'M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75ZM3.75 12h.007v.008H3.75V12Zm0 5.25h.007v.008H3.75V17.25Z' }],
  ],
  table: [
    ['path', { d: 'M3.75 3v18h16.5V3H3.75ZM3.75 9h16.5M3.75 15h16.5M9.75 3v18M15.75 3v18' }],
  ],
  columns: [
    ['path', { d: 'M3.75 5.25h16.5v13.5H3.75zM9 5.25v13.5M15 5.25v13.5' }],
  ],
  filter: [
    ['path', { d: 'M3.75 4.5h16.5L14.25 12v5.25l-4.5 2.25V12L3.75 4.5Z' }],
  ],
  plus: [
    ['path', { d: 'M12 4.5v15m7.5-7.5h-15' }],
  ],
  // Six dots, the grip an element is moved by; filled, as the three dots icon.
  move: ['6', '12', '18'].flatMap((cx) => ['9', '15'].map((cy) => /** @type {const} */ (['circle', { cx, cy, r: '1.5', fill: 'currentColor', stroke: 'none' }]))),
  user: [
    ['circle', { cx: '12', cy: '8.25', r: '3.25' }],
    ['path', { d: 'M5.25 20.25a6.75 6.75 0 0 1 13.5 0' }],
  ],
  x: [
    ['path', { d: 'M6 18 18 6M6 6l12 12' }],
  ],
  'chevron-down': [
    ['path', { d: 'm6.75 9 5.25 5.25L17.25 9' }],
  ],
  'chevron-left': [
    ['path', { d: 'm14.25 18-6-6 6-6' }],
  ],
  'chevron-right': [
    ['path', { d: 'm9.75 18 6-6-6-6' }],
  ],
  calendar: [
    ['path', { d: 'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5' }],
  ],
  // Not of Heroicons' outline set, which has none: its calendar with a small check mark on the page (Owner, 30 December 2026).
  'calendar-check': [
    ['path', { d: 'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5' }],
    ['path', { d: 'm8.75 15 2.25 2.25 4.25-4.5' }],
  ],
  clock: [
    ['path', { d: 'M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' }],
  ],
  tag: [
    ['path', { d: 'M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3ZM6 6h.008v.008H6V6Z' }],
  ],
  tool: [
    ['path', { d: 'M21.75 6.75a4.5 4.5 0 0 1-4.884 4.484c-1.076-.091-2.264.071-2.95.904l-7.152 8.684a2.548 2.548 0 1 1-3.586-3.586l8.684-7.152c.833-.686.995-1.874.904-2.95a4.5 4.5 0 0 1 6.336-4.486l-3.276 3.276a3.004 3.004 0 0 0 2.25 2.25l3.276-3.276c.256.565.398 1.192.398 1.852Z' }],
    ['path', { d: 'M4.867 19.125h.008v.008h-.008v-.008Z' }],
  ],
  cart: [
    ['path', { d: 'M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z' }],
  ],
  'user-group': [
    ['path', { d: 'M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z' }],
  ],
  'presentation-chart-bar': [
    ['path', { d: 'M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6' }],
  ],
  document: [
    ['path', { d: 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z' }],
  ],
  // Not of Heroicons, which has none: three boxes joined by lines, for Display Conditions, after the Owner's reference.
  sitemap: [
    ['path', { d: 'M9 3h6v4.5H9zM3 16.5h6V21H3zM15 16.5h6V21h-6zM12 7.5V12M6 16.5V12h12v4.5' }],
  ],
  folder: [
    ['path', { d: 'M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z' }],
  ],
  layers: [
    ['path', { d: 'M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3' }],
  ],
};

/** The names `createSystemIcon` accepts. */
export const systemIconNames = new Set(Object.keys(systemIconShapes));

/** `createSystemIcon`'s icon as data, for a page made without a browser. @param {string} name @returns {import('@weerax/schemas').WexWebsiteNode} */
export function systemIconNode(name) {
  const shapes = systemIconShapes[/** @type {SystemIconName} */ (name)];
  if (!shapes) throw new Error(`There is no icon ${name}.`);
  return {
    tag: 'svg',
    attributes: { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': OUTLINE_STROKE_WIDTH, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' },
    children: shapes.map(([tag, attributes]) => ({ tag, attributes: { ...attributes }, children: [] })),
  };
}

/** @param {Document} document @param {SystemIconName} name */
export function createSystemIcon(document, name) {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', OUTLINE_STROKE_WIDTH);
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  systemIconShapes[name].forEach(([shape, attributes]) => {
    const node = document.createElementNS(SVG_NAMESPACE, shape);
    Object.entries(attributes).forEach(([attribute, value]) => node.setAttribute(attribute, value));
    svg.append(node);
  });
  return svg;
}

/** @param {Document} document @param {'default'|'small'} [size] */
export function createMoreActionIcon(document, size = 'default') {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.classList.add('wex-more-action-icon');
  if (size === 'small') svg.classList.add('wex-more-action-icon--small');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  ['6', '12', '18'].forEach((cx) => {
    const dot = document.createElementNS(SVG_NAMESPACE, 'circle');
    dot.setAttribute('cx', cx);
    dot.setAttribute('cy', '12');
    dot.setAttribute('r', '1.5');
    svg.append(dot);
  });
  return svg;
}
