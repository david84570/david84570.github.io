// 名相刷題離線快取（2026-12-19 改版）：
// 打開時一律先用手機裡存好的版本（馬上能用），新版由瀏覽器更新 sw.js 時在背景下載，下次打開才換。
// data-／app- 檔名帶內容雜湊，內容沒變就不重新下載；audio/（念佛錄音）、art/（頭像、祖師像）用到才下載，下載過就存著。
const CACHE = 'mingxiang-03f7176167';
const AUDIO = 'mingxiang-audio';
const ART = 'mingxiang-art';
const ASSETS = ["./", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./data-c3c1ed5a80.js", "./app-0e0a8cfdf3.js"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('mingxiang-') && k !== CACHE && k !== AUDIO && k !== ART).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(hit => hit || fetch(req)));
    return;
  }
  const lazy = /\/audio\//.test(url.pathname) ? AUDIO : /\/art\//.test(url.pathname) ? ART : null;
  if (lazy) {
    e.respondWith(caches.open(lazy).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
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
