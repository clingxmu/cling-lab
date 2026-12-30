/* Ling Lab - 轻量离线/二次访问加速 */
const CACHE = 'linglab-v1';
const ASSET = /\.(webp|jpg|jpeg|png|gif|css|js|woff2?|svg)$/i;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (ASSET.test(url.pathname)) {
    // 图片 / 样式：本地优先，命中就秒开
    e.respondWith(
      caches.open(CACHE).then(c =>
        c.match(req).then(hit => hit || fetch(req).then(res => {
          if (res && res.ok) c.put(req, res.clone());
          return res;
        }))
      )
    );
  } else {
    // 页面：网络优先，断网/超时回落到缓存
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) caches.open(CACHE).then(c => c.put(req, res.clone()));
        return res;
      }).catch(() => caches.match(req))
    );
  }
});
