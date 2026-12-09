// Caches the app shell so it opens instantly; data always comes live from the shop PC.
const CACHE = 'cashier-remote-v4';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'scenes.css', 'scenes.js', 'config.js', 'themes.js', 'realtime.js', 'rcrypto.js', 'Cairo.ttf', 'icon.png', 'manifest.json'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Network first (so updates arrive), cache as fallback when offline.
self.addEventListener('fetch', (e) => {
    if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
    e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
