// 名相刷題離線快取（2026-12-19 改版）：
// 打開時一律先用手機裡存好的版本（馬上能用），新版由瀏覽器更新 sw.js 時在背景下載，下次打開才換。
// book/（每本書的題目）用到才下載；新版上線時，手機裡已經有的書在背景換成新的。
// data-／app- 檔名帶內容雜湊，內容沒變就不重新下載；audio/（念佛錄音）、art/（頭像、祖師像）用到才下載，下載過就存著。
const CACHE = 'mingxiang-9fd9247ae5';
const AUDIO = 'mingxiang-audio';
const ART = 'mingxiang-art';
const BOOKS = 'mingxiang-books';
const ASSETS = ["./", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./data-5b8074b6df.js", "./app-a4bd9f5ebf.js"];
const BOOK_FILES = ["abk-b066cf4c96", "aji-f8d22ae79c", "an.1-b2e3e7c737", "bf.1-89d67b3952", "bf.2-9b0b5e0a3d", "bf.3-8d85cb2e1f", "bl-8c6582c5f1", "bsz-4109c6a406", "bxl-c903ae332d", "cwx.1-fc6df5f24a", "cwx.2-438b533337", "cwx.3-7456a2de62", "cwx.4-f40aac0544", "dbz.1-e3d938feaa", "dbz.2-2bf8c59abe", "dbz.3-5c465b95ad", "ddz-87c30ef482", "dfh.1-f419a5b3da", "dfh.2-57b91e9dd2", "dfh.3-a96da0b5f9", "dfh.4-49ccbea9ad", "dfh.5-eeccd8de1f", "dhp.1-7e86e4a8c6", "dhp.2-adb8772ea4", "dhp.3-72e537769c", "dhp.4-42d73c03a9", "dhp.5-ae24c3ec32", "djg.1-c3d6310a1c", "djg.2-e182fe8780", "djr.1-00e686a688", "djr.2-1d098f540a", "djr.3-d9731bf27d", "djr.4-2b141f5983", "dn.1-42b2f27121", "dn.2-78f8d27df7", "dn.3-539023ef3a", "dqx-40cb65b841", "dtj-c2a47af975", "dys-0126d0315f", "dzg.1-e989a54d2c", "dzg.2-40be1d7882", "esl-4cb013a8f3", "fcd.1-25497eb6bf", "fcd.2-41fa77d95a", "ff.1-b5cd132739", "ff.2-02c660d8ae", "ff.3-e4f17fe9cb", "fm.1-a837c4dcae", "fm.10-e331585444", "fm.2-8c2ca748e9", "fm.3-8389884a71", "fm.4-0fc17660f4", "fm.5-28c5fb65fc", "fm.6-26c1a572c2", "fm.7-7a2f7cc4c6", "fm.8-45cf03b7dc", "fm.9-f599ac5132", "fxl-91c32267da", "gsy-0944d58282", "hsp-9a32ef5614", "hy.1-c4bf6d936c", "hy.2-280747d31c", "hy.3-882a5b8e8a", "hy.4-94153efc30", "hy.5-e023c67ef5", "jc.1-152f53bf4e", "jc.10-c963f0226c", "jc.11-5d9ea0e257", "jc.12-d65b66e2b3", "jc.2-6d9c608465", "jc.3-2f379876bf", "jc.4-b0125caf62", "jc.5-c677ec1917", "jc.6-d72a29333c", "jc.7-b29091f505", "jc.8-cafb17795b", "jc.9-8879478cea", "jgz-c13609e8d1", "jj-c81484d979", "jl.1-092ac8d257", "jl.2-ed5be915b6", "jl.3-8e3960afe6", "jl.4-ecc0573b96", "jl.5-38903da60b", "jl.6-85cf72c15e", "jl.7-1f54988d70", "jsm.1-3617be5bbf", "jsm.2-12cd391d1a", "jt.1-7a9d2d713d", "jt.10-2fc03df7e5", "jt.11-c15100e1a7", "jt.12-c148bf24b0", "jt.2-4132180750", "jt.3-a9d54197a6", "jt.4-f96bc8f89e", "jt.5-d2e51cdec8", "jt.6-d2ce205b0d", "jt.7-2027b5b1b6", "jt.8-c78c5ebbc9", "jt.9-b2306fcae6", "kjl.1-425212f1a2", "kjl.10-b3523c8670", "kjl.11-ac798d74b6", "kjl.2-8a8f24a483", "kjl.3-73513e88da", "kjl.4-bb86d3669e", "kjl.5-6c2f86c7a1", "kjl.6-4049a295ab", "kjl.7-59080fdfe2", "kjl.8-0abc31221a", "kjl.9-a98e53971f", "kosha-a126006fdf", "ljx-acf99e558e", "lmm-66a6bb209c", "lqj.1-09d62f7b51", "lqj.2-1dc6cef0f9", "lqj.3-e7ff1dac7e", "lqj.4-ae753cb874", "lyj.1-c86559da35", "lyj.10-316f99e153", "lyj.2-7beed6ebfa", "lyj.3-780ec99116", "lyj.4-a36926063b", "lyj.5-28e0315dac", "lyj.6-b7abc6f84f", "lyj.7-b2ed549e61", "lyj.8-4fa0e2d274", "lyj.9-e8fcefaec6", "mn.1-8e6abb3dca", "qa-6d90965e7d", "qxl.1-1bef7d88e0", "qxl.2-ffb4ac3de7", "qxl.3-b3912f8e99", "qxl.4-f0fecede28", "qxl.5-8194c5fbc4", "ram-edad690e5f", "rzl-640dbebad4", "scz.1-14aceac745", "scz.2-c5648afc70", "sdj-1b846a06a2", "sdl.1-1baf8dbd3e", "sdl.10-fa59ee325e", "sdl.2-264aac8607", "sdl.3-85ca92cce7", "sdl.4-f813f1fdeb", "sdl.5-f1549f0440", "sdl.6-8d56f5fab0", "sdl.7-aa866f3e12", "sdl.8-de5dd407e0", "sdl.9-9c9d49d237", "sdt.1-e3637fd124", "sdt.2-55626a1d91", "sdt.3-6a6712a0c8", "sdt.4-3bb94aab59", "sdt.5-442559c2d0", "sdt.6-00ab78dacf", "sdt.7-f2a7976392", "sdt.8-9d40558550", "sdt.9-64dd48df48", "sem-7e28ae479b", "sjz-653c6779a3", "slx-5a3532437f", "smj-12a1d9784d", "sn.1-3d201807b8", "sn.2-4459f6814f", "song.1-0a417e28bc", "song.2-f4d0dc0cc0", "szp-736a66ce84", "vm.1-c0ab32d224", "vm.2-54d3b1d699", "vm.3-113fb4d89f", "vsm-24c484723c", "wjz.1-4de2f8ba0d", "wjz.2-36e073d3ae", "wlj-8ff5a861e9", "wmj.1-bccc04421d", "wmj.2-9463a86c9a", "wmj.3-600257392f", "wmk-0eb861223d", "wsrm-01458d1448", "wsz-aefe5c800f", "wyl-778cf9858a", "xxb-a516539721", "xyl-2505b4c7fe", "xzg-d6d1e9cd7b", "ybz-55a2c87b78", "yg.1-e2882d4be7", "yg.10-b6a7cf5504", "yg.11-22cc5ba34b", "yg.12-4c9d3d1f71", "yg.13-1f1bb70d3c", "yg.14-30853b702d", "yg.15-f3ef31daf5", "yg.16-ff92d47361", "yg.17-2641a794a2", "yg.18-5a2d5398d4", "yg.19-3fde23022e", "yg.2-8092502ef9", "yg.20-6bba3498b6", "yg.21-d3d25eff57", "yg.22-dd8ae1b430", "yg.23-41210c4761", "yg.24-3b0af700cc", "yg.25-f3cbaf235e", "yg.26-e23679a003", "yg.27-7e59c5797c", "yg.28-7892a6997a", "yg.29-083663f313", "yg.3-de3335e0aa", "yg.30-045311c3a2", "yg.31-95bf8f4503", "yg.32-4e6f2c558d", "yg.33-7491094390", "yg.34-67a49db523", "yg.35-67a7d53f5b", "yg.36-652e9ad2e2", "yg.37-e24c27e317", "yg.38-c2bc760600", "yg.39-ec73204b84", "yg.4-d3d2eabb27", "yg.40-ef30f35d55", "yg.41-31032178c4", "yg.42-fc35cb4621", "yg.43-92d86a091b", "yg.5-292ae790a1", "yg.6-a3a955629b", "yg.7-a41e6ea0ed", "yg.8-575d9ff42b", "yg.9-25ea8b274b", "yjx-c875ad61be", "ylj-2e2d2a3e51", "zbl-39881e2ca9", "zd.1-206d7d04a1", "zd.10-1b1185cd2d", "zd.11-684e1a1314", "zd.12-61cb650754", "zd.13-97c1ad8b1c", "zd.14-28a28113a9", "zd.15-9a469ab6bd", "zd.16-e8329b2372", "zd.17-b3d1a70977", "zd.18-d15920c3cc", "zd.19-ec11784f93", "zd.2-080e28db01", "zd.20-e92da536fe", "zd.21-c60844decf", "zd.22-043d393ba6", "zd.23-f03db9a01c", "zd.24-c8d42f8d75", "zd.25-07b650835e", "zd.26-d5c47b2964", "zd.27-932fb87f5d", "zd.28-164338cd79", "zd.29-3d7d6dc32d", "zd.3-fcf6d8f2d0", "zd.30-2f3e5bfb3b", "zd.31-125641eda3", "zd.32-9e9e4da4eb", "zd.33-3f0de3ee5b", "zd.34-9ec51612b0", "zd.4-aa0a4335d9", "zd.5-0204e29fe0", "zd.6-99c28070af", "zd.7-413440ce07", "zd.8-cb27380189", "zd.9-244180f3ce", "zdk-38901bb961", "zl-f620454ff6", "zlz.1-8af93b1256", "zlz.2-c5e0002985", "zlz.3-d62b3b6089", "zml-7c133458f1", "zrm-e9d4a07901", "zyl-82acaee03b"]; // 每本書現在的檔名：<書>-<雜湊>

// 2026-12-23：首頁一定要跟程式同一版才換版。以前用 addAll，會拿到瀏覽器存了 10 分鐘的舊首頁，
// 舊首頁找不到已刪掉的舊程式，就永遠停在「載入中」。對不上就放棄這次更新，繼續用手機裡的舊版，下次打開再試。
const HASHED = /\/(data|app)-[0-9a-f]+\.js$/;
async function save(c, u) {
  const hashed = HASHED.test(u), hit = hashed && await caches.match(u);
  if (hit) return c.put(u, hit);                                   // 雜湊檔內容不會變：手機裡有就直接沿用，不重新下載
  const res = await fetch(new Request(u === './' ? './?v=9fd9247ae5' : u, { cache: hashed ? 'default' : 'reload' }));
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
