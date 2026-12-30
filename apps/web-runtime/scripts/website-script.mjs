/** The website's one script as the Studio release has it: `src/website/website-scroll.js` and `website-full-menu.js` as they stand, closed off from the
 * page and started. It is loaded with `defer`, so the page is there. */
import { readFileSync } from 'node:fs';

export function websiteScript() {
  const sources = ['website-scroll.js', 'website-full-menu.js'].map((file) => {
    const source = readFileSync(new URL(`../src/website/${file}`, import.meta.url), 'utf8');
    if (/^import /m.test(source)) throw new Error(`${file} has an import; the website gets one file.`);
    return source.replace(/^export /gm, '');
  });
  return `(() => {\n'use strict';\n${sources.join('\n')}\nscrollHeaders(window);\nfullMenus(window);\nbuttonBubbles(window);\n})();\n`;
}
