import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

import { defineConfig, type Plugin } from 'vite';

// @ts-expect-error -- plain JavaScript, outside the type-checked source
import { websiteScript } from './scripts/website-script.mjs';
import { websiteRelease } from './src/website/website-release.js';
// @ts-expect-error -- plain JavaScript, outside the type-checked source
import { kitPlugin } from './studio-workspace/kit-plugin.mjs';

const version = process.env.WEX_STUDIO_ASSET_VERSION ?? '0.0.0';

/** The kit that is built in and offered (ADR 0052). With `none` the Studio has no kit, and its `kit.json` lists that. */
function kitFolder(kit = process.env.WEX_STUDIO_KIT ?? 'scuba') {
  const folder = fileURLToPath(new URL(`../../kits/${kit}`, import.meta.url));
  if (!/^[a-z][a-z0-9-]*$/.test(kit) || existsSync(folder) === (kit === 'none')) throw new Error(`There is no kit ${kit}.`);
  return folder;
}

function studioHostManifest(): Plugin {
  return {
    name: 'wex-studio-host-manifest',
    generateBundle(_options, bundle) {
      const entry = Object.values(bundle).find((item) => item.type === 'chunk' && item.isEntry && item.name === 'wex-studio-host');
      if (!entry || entry.type !== 'chunk') this.error('WEX Studio host entry was not emitted');
      const sheets = Object.values(bundle)
        .filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
        .map((item) => item.fileName)
        .sort();
      const isWebsite = (name: string) => name.startsWith('assets/wex-website-');
      const styles = sheets.filter((name) => !isWebsite(name));
      const fonts = sheets.filter(isWebsite);
      if (fonts.length !== 1) this.error('WEX website fonts were not emitted as one style sheet');
      // For websites, beside the Studio's own (ADR 0051): the CSS exactly as it was generated and tested, and what belongs to it.
      const website = this.emitFile({ type: 'asset', name: 'wex-website.css', source: readFileSync(new URL('./src/website/wex-website.generated.css', import.meta.url), 'utf8') });
      const script = this.emitFile({ type: 'asset', name: 'wex-website-scroll.js', source: websiteScript() });
      this.emitFile({ type: 'asset', fileName: 'website.json', source: `${JSON.stringify(websiteRelease([...fonts, this.getFileName(website)], [this.getFileName(script)]), null, 2)}\n` });
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.json',
        source: `${JSON.stringify({
          entry: entry.fileName,
          styles,
          version,
        }, null, 2)}\n`,
      });
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [studioHostManifest(), kitPlugin(kitFolder())],
  build: {
    outDir: 'studio-host-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        'wex-studio-host': fileURLToPath(new URL('./src/studio-host.js', import.meta.url)),
        'wex-website-fonts': fileURLToPath(new URL('../../packages/wex/src/foundations/font-family.css', import.meta.url)),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
