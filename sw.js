// Офлайн-кэш. При каждом изменении файлов приложения увеличивай VERSION.
const VERSION = 'lf-v6';
const FILES = ['./', 'index.html', 'arabic.html', 'quran.js', 'hifz.html', 'hifz.js', 'hifz-data.js', 'ayahs.js', 'themes.css', 'settings.js', 'tailwind.css', 'words.js', 'app.js', 'srs.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('lf-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
