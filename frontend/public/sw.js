/**
 * Home Poker Platform — Service Worker
 *
 * Provides offline caching and PWA "Add to Homescreen" support.
 * Uses a Cache-First strategy for static assets (JS/CSS/fonts/images)
 * and Network-First for API/Socket.io calls.
 *
 * Version: 1.0.0
 */

const CACHE_NAME = 'home-poker-v1';
const STATIC_ASSETS = [
    '/',
    '/index.html',
];

// ─── Install: Pre-cache critical static assets ────────────────
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS);
        })
    );
    self.skipWaiting();
});

// ─── Activate: Clean up old caches ────────────────────────────
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        })
    );
    self.clients.claim();
});

// ─── Fetch: Cache-First for static, Network-First for API ────
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') return;

    // Network-first for API, Socket.io, and navigation
    if (
        url.pathname.startsWith('/api/') ||
        url.pathname.startsWith('/socket.io') ||
        request.mode === 'navigate'
    ) {
        event.respondWith(networkFirst(request));
        return;
    }

    // Cache-first for everything else (JS, CSS, images, fonts)
    event.respondWith(cacheFirst(request));
});

/**
 * Cache-First strategy: serve from cache, update cache in background.
 */
async function cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) {
        // Fire-and-forget cache update
        fetch(request)
            .then((response) => {
                if (response.ok) {
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, response));
                }
            })
            .catch(() => { });
        return cached;
    }

    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
        }
        return response;
    } catch {
        return new Response('Offline', { status: 503 });
    }
}

/**
 * Network-First strategy: try network, fall back to cache.
 */
async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
        }
        return response;
    } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        return new Response('Offline', { status: 503 });
    }
}
