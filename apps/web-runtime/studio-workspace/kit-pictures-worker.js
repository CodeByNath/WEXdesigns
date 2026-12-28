// The pictures WEX drew for a kit (ADR 0059) have their address on WEX's own site, where they are only once a release has put them. In the WEX
// Studio on this computer they are shown from its own files instead. Local only, never part of a Studio build.
const THERE = 'https://codebynath.github.io/WEXdesigns/kits/';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.destination === 'image' && event.request.url.startsWith(THERE)) event.respondWith(fetch(`/kits/${event.request.url.slice(THERE.length)}`));
});
