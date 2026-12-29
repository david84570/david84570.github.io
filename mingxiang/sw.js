// 名相刷題離線快取（2026-12-19 改版）：
// 打開時一律先用手機裡存好的版本（馬上能用），新版由瀏覽器更新 sw.js 時在背景下載，下次打開才換。
// book/（每本書的題目）用到才下載；新版上線時，手機裡已經有的書在背景換成新的。
// data-／app- 檔名帶內容雜湊，內容沒變就不重新下載；audio/（念佛錄音）、art/（頭像、祖師像）用到才下載，下載過就存著。
const CACHE = 'mingxiang-4ac558da90';
const AUDIO = 'mingxiang-audio';
const ART = 'mingxiang-art';
const BOOKS = 'mingxiang-books';
const ASSETS = ["./", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./events.json", "./data-aaf6ee8672.js", "./app-d92518c7f1.js"];
const BOOK_FILES = ["abk-b066cf4c96", "aji-3d8ad75180", "an.1-219d6b9eb6", "an.10-2e893dd384", "an.11-ac17697320", "an.12-53a52412d5", "an.13-059f28cf6c", "an.14-b3198bf281", "an.15-64afb72896", "an.2-d8de34b0f0", "an.3-ac90f9d7d3", "an.4-cef1e09e73", "an.5-fc24b23712", "an.6-d25f3dd7d2", "an.7-9048a0bff0", "an.8-6c0c4181e0", "an.9-0b9a3ca818", "bcx.1-418105a12d", "bcx.2-4343d05149", "bcx.3-4907b8cbec", "bcx.4-9d70746ce9", "bf.1-09e51d7a54", "bf.2-f73b233f21", "bf.3-69e2405605", "bl-8d0684c49d", "bsz-4109c6a406", "bxl-c903ae332d", "byx.1-21cc4bc257", "byx.2-74a985680b", "cwx.1-ba7bb3f02c", "cwx.2-652387747d", "cwx.3-e5d985fcd2", "cwx.4-ea3a844b3a", "dbz.1-3f4f3391e2", "dbz.2-5327f21e37", "dbz.3-03c1a598d8", "ddz-09b49555cd", "dfh.1-3fe14a0e55", "dfh.2-b871a54f00", "dfh.3-0f8f6883bb", "dfh.4-1b1fdd1808", "dfh.5-d9995b0118", "dhp.1-5e7bfe96c0", "dhp.10-febbb70589", "dhp.11-45f932f8f0", "dhp.2-006dc63d46", "dhp.3-76554a1366", "dhp.4-d525b1ed52", "dhp.5-bbb2896757", "dhp.6-b0928ab93c", "dhp.7-8ce1062b3c", "dhp.8-43b2bc30b5", "dhp.9-c822f6ac61", "djg.1-ef2d6b6d5d", "djg.2-9fa4d0ab45", "djr.1-b630336619", "djr.2-de9c07af52", "djr.3-8918d6871b", "djr.4-9bc4361d72", "dn.1-7472e195c6", "dn.10-d435a71511", "dn.11-cffea06745", "dn.2-78f8d27df7", "dn.3-539023ef3a", "dn.4-404b69be26", "dn.5-f9d4d71fb1", "dn.6-6bd7aa3327", "dn.7-0c015d5f6e", "dn.8-a2fc1ab7aa", "dn.9-99f4de1f46", "dqx-45168f1203", "dtj-23a067f725", "dys-13aa25e9ee", "dzg.1-42046a4c0b", "dzg.2-40be1d7882", "esl-2f884164f1", "fcd.1-31d7a2f2c6", "fcd.2-a15895680d", "ff.1-846daae93e", "ff.2-7ac47303e3", "ff.3-e7f169242b", "fm.1-d3b01b4e4a", "fm.10-47ab9ff00a", "fm.2-6c084c747a", "fm.3-cc9b2e278f", "fm.4-dcb33f98f6", "fm.5-6f990a555b", "fm.6-9396a7608b", "fm.7-6684df2fd4", "fm.8-a679fadecd", "fm.9-89e5aa9641", "fpx.1-c94ce51e32", "fpx.2-963d951475", "fxl-91c32267da", "gsx.1-7a4783a85d", "gsx.2-11584edde2", "gsy-8601ab0e74", "hsp-d45573a78e", "hy.1-ffcc73a185", "hy.2-418e38dd6a", "hy.3-8a34d356d8", "hy.4-c78ac0fcf3", "hy.5-0028c088f5", "jc.1-c828cf2718", "jc.10-fc212b99ef", "jc.11-c8b6679abd", "jc.12-6bd5f47d9c", "jc.2-f6ffa8da40", "jc.3-96a2d0b821", "jc.4-c206803750", "jc.5-6d9cc22aa0", "jc.6-96743b8934", "jc.7-2c63b7f511", "jc.8-eb61a1e52c", "jc.9-0e2384603e", "jgx.1-0392cf1c83", "jgx.2-5852231cad", "jgz-c13609e8d1", "jj-b5c1bd16ed", "jl.1-83c98a99b7", "jl.2-490e8dd373", "jl.3-4ca589b468", "jl.4-1590dc582b", "jl.5-c98f8163ca", "jl.6-f60ce04353", "jl.7-19320f7e09", "jsm.1-f64df2103c", "jsm.2-d26f268fd5", "jt.1-f3a410bb34", "jt.10-c858e1b4b5", "jt.11-87e361eb40", "jt.12-1ecd8dadac", "jt.2-fe9755bb50", "jt.3-e7ffe2cb7b", "jt.4-f1abdfe6f8", "jt.5-992d5f1d17", "jt.6-66a05cebae", "jt.7-6de2d06af8", "jt.8-8e12207d88", "jt.9-6ee3ca4e34", "kjl.1-425212f1a2", "kjl.10-b3523c8670", "kjl.11-5a7bb26a3c", "kjl.2-d8f5b6cc67", "kjl.3-7c56b2a88f", "kjl.4-b88fda8243", "kjl.5-65e117b2c9", "kjl.6-29a7e7f0d9", "kjl.7-59080fdfe2", "kjl.8-0abc31221a", "kjl.9-a98e53971f", "kosha-390ebcb602", "ldx.1-07baa49b3a", "ldx.2-a2e9bba361", "ldx.3-2b79ae13af", "ldx.4-7015786a5c", "ldx.5-4c499b5584", "ljx-acf99e558e", "lmm-66a6bb209c", "lqj.1-09d62f7b51", "lqj.2-d7b4006181", "lqj.3-d2fcef8534", "lqj.4-ae753cb874", "lyj.1-7eec930be3", "lyj.10-7f22c7eb49", "lyj.2-12d0d8dee4", "lyj.3-b37890812c", "lyj.4-2d835f3697", "lyj.5-8e2e61b07d", "lyj.6-75f639a4f9", "lyj.7-52719dd3af", "lyj.8-e1c78c4cfc", "lyj.9-bc7bb2fe0b", "mn.1-53514e38ba", "mn.10-8d41de2085", "mn.11-e187f35f8d", "mn.12-e519edb32a", "mn.13-d872c409b2", "mn.14-1b12c0e76b", "mn.15-1d60fab2f8", "mn.16-b6016a9f58", "mn.2-0675db3b20", "mn.3-fa1325b9da", "mn.4-45795ac65e", "mn.5-5d83cc5827", "mn.6-ad1cdfeea6", "mn.7-175e2656ed", "mn.8-57ccda5eaa", "mn.9-45126e256a", "mzx.1-ebbc2ded3c", "mzx.10-8b6b3102f9", "mzx.2-2febd63d31", "mzx.3-3372f302c4", "mzx.4-85d31ee9b7", "mzx.5-b3232abf27", "mzx.6-a989edd714", "mzx.7-232b5b54ee", "mzx.8-eea52bf0ec", "mzx.9-c19b400331", "nbx.1-a73232b336", "nbx.10-a93a5b78cf", "nbx.2-52c6d36eea", "nbx.3-45aaa12cf3", "nbx.4-8ec0e5bb41", "nbx.5-b298f0507c", "nbx.6-db9262b248", "nbx.7-982d4d3be5", "nbx.8-f029d12559", "nbx.9-164781403b", "pxx-af068b0c5d", "qa-0a5caccbf3", "qxl.1-1cbd35065b", "qxl.2-ffb4ac3de7", "qxl.3-b3912f8e99", "qxl.4-5a48a94da4", "qxl.5-8df0040460", "ram-11dde18d20", "rzl-f78589984c", "scx.1-152caa903d", "scx.2-7153f213ea", "scx.3-acd2e5fb32", "scz.1-14aceac745", "scz.2-7493449e5c", "sdj-fc49086d2f", "sdl.1-31faaef606", "sdl.10-10e6b69689", "sdl.2-dda46eff7d", "sdl.3-6ecce2a67d", "sdl.4-17dd619077", "sdl.5-c9b79b4d8a", "sdl.6-32094e412e", "sdl.7-736c477709", "sdl.8-bba6095c4a", "sdl.9-2108fa14d9", "sdt.1-f100d98306", "sdt.2-89bcc10c91", "sdt.3-dce2e3d957", "sdt.4-a24eb9f9e2", "sdt.5-80e2ff81e7", "sdt.6-96b01314b4", "sdt.7-3cadf94015", "sdt.8-a9d952b5b4", "sdt.9-15425ef8e7", "sem-728cea87a8", "sjz-f44d6fe9ed", "slx-7f806aac76", "smj-8280c0d910", "sn.1-0a69df9524", "sn.10-5b6f9ebdf5", "sn.11-7583b0c7ed", "sn.12-63ae744aec", "sn.13-1e80a5f5f8", "sn.14-4d6af7d8dd", "sn.2-4459f6814f", "sn.3-9c23b5cd86", "sn.4-0c5da09d7b", "sn.5-560e74e73c", "sn.6-704681cd3e", "sn.7-49163eab27", "sn.8-64b772f2de", "sn.9-fa2ab537e1", "song.1-0a417e28bc", "song.2-b31db95f6e", "spx.1-6314d8c553", "spx.2-032e54dc6b", "spx.3-b99511662c", "szp-736a66ce84", "upx.1-8de254700b", "upx.2-73080614ed", "upx.3-725aa021a8", "vm.1-26230eb0f4", "vm.10-3a758436af", "vm.11-836f940694", "vm.12-0d73a78efd", "vm.13-10310d83ca", "vm.14-915892e0b2", "vm.15-0db97ea3f6", "vm.16-692a38c946", "vm.17-89ea80682d", "vm.18-322583280e", "vm.19-05babee55d", "vm.2-132a11b6b9", "vm.20-c69c16ffeb", "vm.21-aeb8f4829b", "vm.22-6f4983e551", "vm.23-b644b45463", "vm.24-a21f69dd22", "vm.25-2a214f1e3b", "vm.26-8821b732cb", "vm.27-025bbdc20a", "vm.28-1989012181", "vm.29-242afc3c99", "vm.3-a950d66117", "vm.4-cf8f3954b4", "vm.5-dd20f69e1f", "vm.6-714b87908d", "vm.7-b6b20d2754", "vm.8-efd58a029c", "vm.9-34e7b6eb24", "vsm-8ca9ed0063", "wjs-eb04311ec9", "wjz.1-323bbe524c", "wjz.2-7486f40258", "wlj-525a6a8b50", "wmj.1-1446e19b22", "wmj.2-f59754bf41", "wmj.3-a245455cfb", "wmk-53a0a7ec7d", "wsrm-881cdb211b", "wsz-bab2bea0ef", "wyl-778cf9858a", "xxb-a516539721", "xyl-2505b4c7fe", "xyx.1-776aad670d", "xyx.2-700403cb68", "xzg-ff31cb5781", "ybz-55a2c87b78", "yg.1-db179413fc", "yg.10-2ff2b4a5fe", "yg.11-e80523388d", "yg.12-2a53fe452d", "yg.13-b4dae814b7", "yg.14-9d3febd390", "yg.15-73140d0434", "yg.16-a2050929f0", "yg.17-77f54120f3", "yg.18-976a76ff36", "yg.19-37ce96268d", "yg.2-2910f66f1c", "yg.20-7d9a50a200", "yg.21-c14e7fc3c8", "yg.22-669f515ab8", "yg.23-a022e256ca", "yg.24-866d122517", "yg.25-1f80910e17", "yg.26-9a5db40a37", "yg.27-107ed1cf6b", "yg.28-a594c09f54", "yg.29-f1d93c9467", "yg.3-71bab2a4ea", "yg.30-7acbc77476", "yg.31-417f26ffb9", "yg.32-b00e6ca4d4", "yg.33-a8a66b84cb", "yg.34-af81513a1b", "yg.35-8320fab473", "yg.36-de81ef0174", "yg.37-9953596e36", "yg.38-f116b8acaf", "yg.39-b3516dcba0", "yg.4-7d2e433337", "yg.40-2d15693b6a", "yg.41-6b18bc9d51", "yg.42-68a4fb7860", "yg.43-92d86a091b", "yg.5-04ecd6c75a", "yg.6-cf515aaf54", "yg.7-83b72e20a9", "yg.8-af67233d41", "yg.9-1bd454b103", "yjx-5ed4a98ad2", "ylj-227c678a53", "zax.1-a2751be709", "zax.2-1f407e58fd", "zax.3-fdd7ea8ca5", "zax.4-a034aa7d95", "zax.5-d014528fff", "zax.6-2ca485504f", "zax.7-d1ebc32c0b", "zax.8-9b73d909b9", "zbl-39881e2ca9", "zbx.1-516e9c1885", "zbx.2-f00114245f", "zcx-f80721feae", "zd.1-3c3ebef6b4", "zd.10-e508def12b", "zd.11-f76f1e3125", "zd.12-b4a8c015b0", "zd.13-f9c87dcbf2", "zd.14-780e0bda36", "zd.15-50276165f0", "zd.16-f2391fbfbd", "zd.17-a232f15eca", "zd.18-8a61348445", "zd.19-81d8d231ac", "zd.2-2527fe69f1", "zd.20-358db3ef08", "zd.21-e5a14b9002", "zd.22-1beb8ab0fb", "zd.23-51015272dd", "zd.24-54254b99a2", "zd.25-b4c0d17e65", "zd.26-c99913d42e", "zd.27-5903d5f2fa", "zd.28-f76a753315", "zd.29-caed11d8df", "zd.3-c54caa796f", "zd.30-c85a35e71e", "zd.31-6a7dec3843", "zd.32-36e679c7c5", "zd.33-3f0de3ee5b", "zd.34-9ec51612b0", "zd.4-7a768b303e", "zd.5-d5a99b5119", "zd.6-a555e7a0af", "zd.7-d6eba15fed", "zd.8-20f60d6d7c", "zd.9-045a6a239f", "zdk-07f85b10ba", "zhx.1-3ed97eaad0", "zhx.2-56cd6f78cc", "zhx.3-3baa46ee6b", "zhx.4-3ad888039b", "zjx.1-f30faf15ac", "zjx.10-5efbdae55d", "zjx.11-655a6679f0", "zjx.12-7f284a087f", "zjx.2-e30b125d9d", "zjx.3-352cc8b888", "zjx.4-f6d35ef2f4", "zjx.5-620c257e10", "zjx.6-8966212f75", "zjx.7-12d920e5b9", "zjx.8-e954f2cc2d", "zjx.9-171e2becbb", "zl-6c35a7560e", "zlz.1-3f4adb6f34", "zlz.2-e95531b72e", "zlz.3-73cb1efa0a", "zml-da1cbffa7d", "zrm-4eb5901e46", "zyl-82acaee03b", "zyx.1-4e39ac9c52", "zyx.2-70abbff025", "zyx.3-277c9f14c7", "zyx.4-3a43160720"]; // 每本書現在的檔名：<書>-<雜湊>

// 2026-12-23：首頁一定要跟程式同一版才換版。以前用 addAll，會拿到瀏覽器存了 10 分鐘的舊首頁，
// 舊首頁找不到已刪掉的舊程式，就永遠停在「載入中」。對不上就放棄這次更新，繼續用手機裡的舊版，下次打開再試。
const HASHED = /\/(data|app)-[0-9a-f]+\.js$/;
async function save(c, u) {
  const hashed = HASHED.test(u), hit = hashed && await caches.match(u);
  if (hit) return c.put(u, hit);                                   // 雜湊檔內容不會變：手機裡有就直接沿用，不重新下載
  const res = await fetch(new Request(u === './' ? './?v=4ac558da90' : u, { cache: hashed ? 'default' : 'reload' }));
  if (!res.ok) throw new Error(`${u} ${res.status}`);
  if (u === './') {
    const html = await res.clone().text();
    if (!ASSETS.filter(a => HASHED.test(a)).every(a => html.includes(a.slice(2)))) throw new Error('首頁還是舊版，下次再更新');
  }
  return c.put(u, res);
}
const fill = () => caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => save(c, u))));
// 手機裡有的書換成新版。12-24 以前的使用者手機裡是整包題庫，第一次更新就把全部的書存好，離線能刷的不會變少。
// 哪一本沒下載成功都不擋更新，打開時頁面會再補（bookload.js 的 bkWarm）
const bookOf = f => f.slice(0, f.lastIndexOf('-'));
const bookUrl = f => `./book/${f}.json`;
async function books() {
  const c = await caches.open(BOOKS), had = (await c.keys()).map(r => new URL(r.url).pathname.split('/').pop().replace('.json', ''));
  const old = (await caches.keys()).some(k => /^mingxiang-[0-9a-f]{10,}$/.test(k) && k !== CACHE);
  const mine = new Set(had.map(bookOf)), have = new Set(had);
  const want = BOOK_FILES.filter(f => !have.has(f) && (mine.has(bookOf(f)) || (!had.length && old)));
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (want.length) { const u = bookUrl(want.shift()); try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (err) { console.warn('這本書先跳過', u); } }
  }));
}
self.addEventListener('install', e => {
  e.waitUntil(fill().then(() => books().catch(err => console.warn('書沒有存完', err))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('mingxiang-') && k !== CACHE && k !== AUDIO && k !== ART && k !== BOOKS).map(k => caches.delete(k))))
    .then(() => caches.open(BOOKS)).then(async c => { const now = new Set(BOOK_FILES.map(f => new URL(bookUrl(f), self.registration.scope).href)); for (const r of await c.keys()) if (!now.has(r.url)) await c.delete(r); })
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
  const lazy = /\/audio\//.test(url.pathname) ? AUDIO : /\/art\//.test(url.pathname) ? ART : /\/book\//.test(url.pathname) ? BOOKS : null;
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
