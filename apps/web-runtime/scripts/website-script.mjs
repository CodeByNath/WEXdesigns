/** The website's script as the Studio release has it: `src/website/website-scroll.js` as it stands, closed off from the page and started. It is
 * loaded with `defer`, so the page is there. */
import { readFileSync } from 'node:fs';

export function websiteScript() {
  const source = readFileSync(new URL('../src/website/website-scroll.js', import.meta.url), 'utf8');
  if (/^import /m.test(source)) throw new Error('website-scroll.js has an import; the website gets one file.');
  return `(() => {\n'use strict';\n${source.replace(/^export /gm, '')}\nscrollHeaders(window);\n})();\n`;
}
