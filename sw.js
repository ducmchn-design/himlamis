/* Service Worker — chỉ lưu đệm "vỏ" ứng dụng (các tệp cùng tên miền). Không chạm tới dữ liệu Google. */
const VERSION = 'hlis-shell-v8';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon.png'];
const SHELL_URLS = SHELL.map(u => new URL(u, self.location).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hlis-shell-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // Google/Apps Script: để trình duyệt tự xử lý
  // Chỉ đệm vỏ và các trang; ảnh, video để trình duyệt tự tải, tránh đầy bộ nhớ máy
  const page = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || !(page || SHELL_URLS.includes(url.origin + url.pathname))) return;
  // Mạng trước, đệm sau: luôn lấy bản mới nhất khi có mạng; mất mạng thì vẫn mở được vỏ ứng dụng
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(url.origin + url.pathname, cp))); } return r; })
    .catch(() => caches.open(VERSION).then(c => c.match(url.origin + url.pathname).then(r => r || (page ? c.match('./index.html') : Response.error())))));
});
