// Fixture and test only: a Header as the template editor stores it, with a logo, a menu, an icon and a button, each differing by
// device somewhere. Not content for any business.
const id = (/** @type {string} */ name) => `el-${name.padEnd(16, 'a')}`;
/** @param {string} name @param {string} text @param {string} link */
const menuLink = (name, text, link) => ({
  id: id(name), type: 'text', content: { kind: 'static', text }, link, children: [],
  settings: { desktop: { type: 'navigation-default', 'text-color': 'dark' }, tablet: { type: 'navigation-small' } },
});

export const headerTemplateTestSnapshot = () => ({
  schema: 'wex-template-configuration@2', id: 'header', kind: 'header',
  roots: [{
    id: id('wrapper'), type: 'div',
    settings: { all: { tag: 'header' }, desktop: { direction: 'row', justify: 'space-between', align: 'center', 'content-width': '1200', padding: '16', border: '1' }, mobile: { padding: '8' } },
    children: [
      { id: id('logo'), type: 'image', link: '/', children: [],
        content: { kind: 'static', image: { src: 'https://example.test/logo.svg', alt: 'Example "logo" & name' } },
        settings: { desktop: { 'image-width': '160px', 'image-height': '48px', fit: 'contain' }, mobile: { 'image-width': '96px' } } },
      { id: id('menu'), type: 'div', settings: { all: { tag: 'nav' }, desktop: { direction: 'row', 'column-gap': '24', padding: '0', 'flex-size': 'none' }, mobile: { direction: 'column', 'row-gap': '4' } },
        children: [menuLink('menuone', 'Courses', '/courses'), menuLink('menutwo', 'Trips <new>', '/trips'), menuLink('menuthree', 'Contact', '#contact')] },
      { id: id('phone'), type: 'icon', link: 'tel:+61700000000', children: [],
        settings: { all: { icon: 'device-phone-mobile' }, desktop: { 'icon-size': '32px', background: 'accent-dark', padding: '8', radius: 'large', 'icon-hover-color': 'yellow' }, mobile: { 'icon-size': '20px', 'icon-rotate': '15deg' }, tablet: { background: 'light' } } },
      { id: id('button'), type: 'div', link: 'https://example.test/book', settings: { desktop: { background: 'added-brand', padding: '12', radius: 'default-8', shadow: 'light', 'flex-size': 'none' }, mobile: { visibility: 'hide' } },
        children: [{ id: id('label'), type: 'text', content: { kind: 'static', text: 'Book now' }, link: '/inner', children: [], settings: { desktop: { type: 'body-default', weight: 'regular', 'text-color': 'white', 'text-align': 'center' } } }] },
      { id: id('empty'), type: 'text', settings: {}, children: [] },
    ],
  }],
});

/** A Header with a Menu that is behind its button from Tablet down, a Dropdown in it and a link beside that (ADR 0055). */
export const menuTemplateTestSnapshot = () => ({
  schema: 'wex-template-configuration@2', id: 'header', kind: 'header',
  roots: [{
    id: id('wrapper'), type: 'div', settings: { all: { tag: 'header' }, desktop: { direction: 'row', background: 'dark' } },
    children: [{
      id: id('menu'), type: 'menu',
      settings: { desktop: { direction: 'row', 'column-gap': '24', 'flex-size': 'grow', 'icon-color': 'added-brand' }, tablet: { 'menu-as': 'button', direction: 'column', background: 'added-brand', padding: '16', order: 'last' } },
      children: [
        { id: id('dropdown'), type: 'dropdown', settings: { mobile: { visibility: 'hide' } }, children: [
          { id: id('entry'), type: 'dropdown-entry', settings: { desktop: { direction: 'row', align: 'center' } }, children: [
            { ...menuLink('opener', 'Courses', '/not-used') },
            { id: id('arrow'), type: 'icon', settings: { all: { icon: 'chevron-down' }, desktop: { 'icon-size': '16px' } }, children: [] },
          ] },
          { id: id('panel'), type: 'dropdown-panel', settings: { desktop: { background: 'white', padding: '16' } }, children: [menuLink('first', 'All courses', '/courses')] },
        ] },
        menuLink('beside', 'Contact', '#contact'),
      ],
    }],
  }],
});

/** The same Header, staying on screen: it shrinks, moves and hides, its Menu is in a row on Desktop, Both on Tablet and behind its plus on Mobile, and
 * one entry is behind the plus. */
export const scrollTemplateTestSnapshot = () => {
  const template = menuTemplateTestSnapshot();
  const [root] = template.roots;
  Object.assign(root.settings.all, { 'scroll-stay': 'on', 'scroll-shrink': 'on', 'scroll-bottom': 'on', 'scroll-hide': 'on' });
  Object.assign(root.settings.desktop, { 'small-background': 'added-brand', 'small-radius': 'round', 'small-shadow': 'medium' });
  const [menu] = root.children;
  Object.assign(menu.settings, { all: { 'menu-icon': 'plus' }, mobile: { 'menu-as': 'button', order: 'first' } });
  Object.assign(menu.settings.tablet, { 'menu-as': 'both' });
  Object.assign(menu.children[1].settings, { desktop: { ...menu.children[1].settings.desktop, 'menu-place': 'button' } });
  return template;
};

/** The same again with a full screen menu, one entry only in it, and a split button beside the Menu (ADR 0058). */
export const fullMenuTemplateTestSnapshot = () => {
  const template = scrollTemplateTestSnapshot();
  const [root] = template.roots;
  const [menu] = root.children;
  menu.settings.all['menu-more'] = 'on';
  menu.settings.desktop['full-color'] = 'added-brand';
  menu.settings.tablet['full-color'] = 'yellow';
  Object.assign(menu.children[0].settings, { desktop: { 'menu-place': 'button' } });
  menu.children[1].settings.desktop['menu-place'] = 'more';
  const [first] = menuTemplateTestSnapshot().roots[0].children[0].children;
  const [entry, panel] = first.children;
  root.children.push({ id: id('split'), type: 'dropdown', link: '/book', settings: { all: { 'dropdown-opens': 'arrow' }, desktop: { 'flex-size': 'none' } }, children: [
    { ...entry, id: id('splitentry'), settings: { desktop: { ...entry.settings.desktop, background: 'accent', padding: '12', 'column-gap': '8' } }, children: [
      { id: id('splitwords'), type: 'text', content: { kind: 'static', text: 'Book now' }, settings: { desktop: { 'text-color': 'white' } }, children: [] },
      { ...entry.children[1], id: id('splitarrow') },
    ] },
    { ...panel, id: id('splitpanel'), children: [menuLink('splitfirst', 'Try scuba', '/book/try')] },
  ] });
  return template;
};

/** The same again with pictures behind the button (ADR 0059): a Dropdown and a Div, each with a picture and a link, and one entry only in More. */
export const pictureMenuTemplateTestSnapshot = () => {
  const template = fullMenuTemplateTestSnapshot();
  const [menu] = template.roots[0].children;
  menu.settings.all['menu-behind'] = 'pictures';
  const picture = (name) => ({ id: id(name), type: 'image', content: { kind: 'static', image: { src: `https://example.com/${name}.svg`, alt: '' } }, settings: { desktop: { 'image-width': '140px' } }, children: [] });
  menu.children[0].link = '/courses';
  menu.children[0].children[0].children.unshift(picture('picone'));
  menu.children.splice(1, 0, { id: id('snorkel'), type: 'div', link: '/snorkel', settings: { desktop: { 'menu-place': 'button', padding: '0' } }, children: [
    { id: id('snorkelname'), type: 'text', content: { kind: 'static', text: 'Snorkel' }, settings: { desktop: { 'text-color': 'added-brand' } }, children: [] }, picture('pictwo'),
  ] });
  return template;
};

/** A business's Foundation with settings as well: a type, both paddings and both gaps, differing by device. */
export const businessFoundationTestSnapshot = () => ({
  ...businessColoursTestSnapshot(), schema: 'wex-foundation-profile@2',
  settings: {
    'heading-large': { desktop: { size: '48', weight: 'light' }, mobile: { size: '32', 'line-height': '40' } },
    'navigation-default': { desktop: { style: 'italic' }, tablet: { size: '20' } },
    'main-wrapper': { desktop: { padding: '40' }, mobile: { padding: '0' } },
    div: { tablet: { padding: '12' } },
    items: { desktop: { 'column-gap': '32' }, mobile: { 'row-gap': '4', 'column-gap': '2' } },
  },
});

/** Its business colours: one WEX colour changed and one added. */
export const businessColoursTestSnapshot = () => ({
  schema: 'wex-foundation-profile@1', colours: { 'accent-dark': '#ffd200' },
  custom: [{ id: 'brand', group: 'base', name: 'Brand', value: '#7a1f5c' }],
});
