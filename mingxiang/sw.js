// 名相刷題離線快取。頁面：先走網路（拿新版），4 秒沒回應或離線就用快取；其他檔案：快取優先。
const CACHE = 'mingxiang-2878b8053cf1';
const ASSETS = ['./', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];
const TIMEOUT_MS = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('mingxiang-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const withTimeout = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await withTimeout(fetch(req, { cache: 'no-cache' }), TIMEOUT_MS);
        if (res.ok) await cache.put('./', res.clone());
        return res;
      } catch (err) {
        return (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});

// 每日提醒：推播不帶內容，從頁面存的 mx-prefs 挑一則經論法語（remind.js）
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let p = {};
    try { const r = await (await caches.open('mx-prefs')).match('prefs.json'); if (r) p = await r.json(); } catch (err) {}
    const en = p.lang === 'en', qs = Array.isArray(p.q) ? p.q : [], q = qs.length ? qs[Math.floor(Math.random() * qs.length)] : null;
    const body = q ? (en ? `${q.en}
— ${q.s_en}` : `${q.q}
${q.s}`) : (en ? 'Time for today’s terms.' : '來刷今天的名相吧。');
    await self.registration.showNotification(en ? 'Daily practice · Buddhist terms' : '名相刷題・今日功課',
      { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'mx-daily', lang: en ? 'en' : 'zh-Hant', data: { url: './' } });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : clients.openWindow('./');
  }));
});
