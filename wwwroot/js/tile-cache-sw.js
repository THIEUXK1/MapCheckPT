// Service worker lưu ô bản đồ đã xem vào Cache Storage → lần sau mở/phóng to nhanh hơn, mất mạng vẫn xem được vùng cũ.
// Chiến lược: cache-first; ô quá MAX_AGE thì tải lại, tải lỗi vẫn dùng bản cũ.
'use strict';

const CACHE = 'map-tiles-v2'; // v2: bỏ các ô "Map data not yet available" đã lưu ở v1
const MAX_AGE = 30 * 24 * 60 * 60 * 1000; // 30 ngày
const MAX_ENTRIES = 5000;                 // ~ vài chục MB
const TILE_HOSTS = ['server.arcgisonline.com', 'tile.openstreetmap.org', 'tiles.stadiamaps.com'];

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        // Xoá cache phiên bản cũ.
        const names = await caches.keys();
        await Promise.all(names.filter((n) => n.startsWith('map-tiles-') && n !== CACHE).map((n) => caches.delete(n)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (!TILE_HOSTS.includes(url.hostname)) return;
    event.respondWith(handleTile(req));
});

async function handleTile(req) {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    if (cached && Date.now() - Number(cached.headers.get('X-Cached-At') || 0) < MAX_AGE) {
        return cached;
    }

    try {
        const res = await fetch(req);
        if (res.ok && res.type === 'cors') {
            const blob = await res.clone().blob();
            const stored = new Response(blob, {
                headers: {
                    'Content-Type': res.headers.get('Content-Type') || 'image/png',
                    'X-Cached-At': String(Date.now())
                }
            });
            await cache.put(req, stored);
            trimSoon(cache);
        }
        return res;
    } catch (err) {
        if (cached) return cached; // mất mạng → dùng bản cũ
        throw err;
    }
}

// Giữ cache không vượt MAX_ENTRIES: xoá ô cũ nhất (keys() trả theo thứ tự thêm vào).
let trimTimer = 0;
function trimSoon(cache) {
    clearTimeout(trimTimer);
    trimTimer = setTimeout(async () => {
        const keys = await cache.keys();
        const extra = keys.length - MAX_ENTRIES;
        for (let i = 0; i < extra; i++) await cache.delete(keys[i]);
    }, 5000);
}
