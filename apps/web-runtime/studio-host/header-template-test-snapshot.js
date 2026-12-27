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
