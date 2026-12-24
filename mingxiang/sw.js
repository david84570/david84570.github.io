// 名相刷題離線快取（2026-12-19 改版）：
// 打開時一律先用手機裡存好的版本（馬上能用），新版由瀏覽器更新 sw.js 時在背景下載，下次打開才換。
// data-／app- 檔名帶內容雜湊，內容沒變就不重新下載；audio/（念佛錄音）、art/（頭像、祖師像）用到才下載，下載過就存著。
const CACHE = 'mingxiang-ce594d7e01';
const AUDIO = 'mingxiang-audio';
const ART = 'mingxiang-art';
const ASSETS = ["./", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./data-1ca91d1550.js", "./app-62e38dc5c8.js"];

// 2026-12-23：首頁一定要跟程式同一版才換版。以前用 addAll，會拿到瀏覽器存了 10 分鐘的舊首頁，
// 舊首頁找不到已刪掉的舊程式，就永遠停在「載入中」。對不上就放棄這次更新，繼續用手機裡的舊版，下次打開再試。
const HASHED = /\/(data|app)-[0-9a-f]+\.js$/;
async function save(c, u) {
  const hashed = HASHED.test(u), hit = hashed && await caches.match(u);
  if (hit) return c.put(u, hit);                                   // 雜湊檔內容不會變：手機裡有就直接沿用，不重新下載
  const res = await fetch(new Request(u === './' ? './?v=ce594d7e01' : u, { cache: hashed ? 'default' : 'reload' }));
  if (!res.ok) throw new Error(`${u} ${res.status}`);
  if (u === './') {
    const html = await res.clone().text();
    if (!ASSETS.filter(a => HASHED.test(a)).every(a => html.includes(a.slice(2)))) throw new Error('首頁還是舊版，下次再更新');
  }
  return c.put(u, res);
}
const fill = () => caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => save(c, u))));
self.addEventListener('install', e => {
  e.waitUntil(fill().then(() => self.skipWaiting()));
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
    const hit = caches.open(CACHE).then(c => c.match('./'));
    e.respondWith(hit.then(h => h || fetch(req)));
    e.waitUntil(hit.then(h => h || fill()).catch(err => console.warn('離線快取沒補存成功', err)));   // 快取被清掉過：背景補存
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
