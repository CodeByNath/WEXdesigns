// The places of a website with posts, pages and media, in the order of the Owner's reference (27 December 2026; ADR 0053). For the WEX Studio's
// kit and the fixture; a host lists its own, with these codes for the same places. Not part of a Studio build.

/** @param {string} code @param {string} name @param {boolean} [items] one of them can be chosen */
const type = (code, name, items = true) => ({ code, name, items });

export const websitePlaces = () => ({
  archive: [
    { title: null, types: [type('all', 'All archives', false), type('author', 'Author archive'), type('date', 'Date archive', false), type('search', 'Search results', false)] },
    { title: 'Posts archive', types: [
      type('post', 'Posts archive', false), type('category', 'Categories'), type('category-child', 'Direct child Category of'),
      type('category-any-child', 'Any child Category of'), type('tag', 'Tags'),
    ] },
  ],
  singular: [
    { title: null, types: [type('all', 'All singular', false), type('front-page', 'Front page', false)] },
    { title: 'Post', types: [
      type('post', 'Posts'), type('post-in-category', 'In Category'), type('post-in-category-child', 'In child Categories'),
      type('post-in-tag', 'In Tag'), type('post-by-author', 'Posts by author'),
    ] },
    { title: 'Page', types: [type('page', 'Pages'), type('page-by-author', 'Pages by author')] },
    { title: 'Media', types: [type('media', 'Media'), type('media-by-author', 'Media by author')] },
    { title: null, types: [type('child', 'Direct child of'), type('any-child', 'Any child of'), type('by-author', 'By author'), type('not-found', '404 page', false)] },
  ],
});
