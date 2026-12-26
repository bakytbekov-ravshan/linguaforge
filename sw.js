// Офлайн-кэш. При каждом изменении файлов приложения увеличивай VERSION.
const VERSION = 'lf-v17';
const FILES = ['./', 'index.html', 'arabic.html', 'quran.js', 'hifz.html', 'hifz.js', 'hifz-data.js', 'ayahs.js', 'ar-words.js', 'ar-plan.js', 'rules.js', 'german.html', 'de.js', 'de-words.js', 'top-words.js', 'en-more.js', 'en-examples.js', 'de-more.js', 'canada.js', 'texts.js', 'listen.js', 'interview.js', 'themes.css', 'settings.js', 'tailwind.css', 'words.js', 'app.js', 'srs.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Удаляем только старые версии файлов приложения. Кэши звука (lf-audio-*) не трогаем.
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => /^lf-v\d+$/.test(k) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Сначала сеть (свежие файлы, все страницы одной версии), при её отсутствии или медленной сети - кэш.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = () => cache.match(req, { ignoreSearch: true });
    try {
      const res = await Promise.race([
        fetch(req),
        new Promise((_, no) => setTimeout(no, 4000))
      ]);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      return (await cached()) || (req.mode === 'navigate' ? await cache.match('index.html') : Response.error());
    }
  })());
});
