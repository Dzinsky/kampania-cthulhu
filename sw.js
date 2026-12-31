/* Aplikacja otwiera się też bez zasięgu. Zawsze najpierw pyta sieć o najnowszą wersję, a zapisanej używa tylko,
   gdy sieci nie ma, więc nikt nie zostaje na starej. Bazy danych i innych adresów nie dotyka. */
const P = 'kampania-pliki';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location.href).pathname)) return;
  const klucz = u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(P);
    try {
      const r = await fetch(u.searchParams.has('v') ? u.href : klucz, { cache: 'no-cache' });
      if (r.ok && !r.redirected) await c.put(klucz, r.clone());
      return r;
    } catch (b) { const s = await c.match(klucz); if (s) return s; throw b; }
  })());
});
