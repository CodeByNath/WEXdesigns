import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';

// @ts-expect-error -- plain JavaScript, outside the type-checked source
import { createKitFiles, createKitHandler, KIT_PATH } from './studio-workspace/kit-files.mjs';
// @ts-expect-error -- plain JavaScript, outside the type-checked source
import { createMediaServer, MEDIA_PATH } from './studio-workspace/media-server.mjs';

// The WEX Studio on this computer, saving into the kit's own files (ADR 0052). Never built, never on the network.
export default defineConfig({
  base: '/',
  server: { host: '127.0.0.1', port: Number(process.env.WEX_STUDIO_PORT ?? 5180), strictPort: true,
    // Vite gives out any file of the repository by its path: not those of the media library (ADR 0067). The others are its own.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.media/**'] } },
  plugins: [{
    name: 'wex-kit-files',
    apply: 'serve',
    configureServer(server) {
      const folder = fileURLToPath(new URL(process.env.WEX_KIT_FOLDER ?? '../../kits/scuba', import.meta.url));
      const media = createMediaServer(folder);
      server.middlewares.use(KIT_PATH, createKitHandler(createKitFiles(folder, media.store)));
      server.middlewares.use(MEDIA_PATH, media.handler);
      server.httpServer?.once('close', media.stop);
      process.once('exit', media.stopNow);
    },
  }],
});
