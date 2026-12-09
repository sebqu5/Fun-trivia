const CACHE_VERSION = "funtrivia-v4.2.4";
const CACHE_NAME = CACHE_VERSION;

const BASE_PATH = "/Fun-trivia/";

const PRECACHE_URLS = [
    BASE_PATH,
    BASE_PATH + "index.html",
    BASE_PATH + "Build/FunTriviaBuild.loader.js",
    BASE_PATH + "Build/FunTriviaBuild.framework.js",
    BASE_PATH + "Build/FunTriviaBuild.data",
    BASE_PATH + "Build/FunTriviaBuild.wasm",
    BASE_PATH + "icon-192.png",
    BASE_PATH + "icon-512.png"
];

/* INSTALL */
self.addEventListener("install", event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);

        for (const url of PRECACHE_URLS) {
            try {
                const response = await fetch(url, {
                    cache: "no-store"
                });

                if (response.ok) {
                    await cache.put(url, response);
                } else {
                    console.warn("Could not cache:", url, response.status);
                }
            } catch (err) {
                console.warn("Failed to cache:", url, err);
            }
        }

        await self.skipWaiting();
    })());
});

/* ACTIVATE */
self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();

        await Promise.all(
            keys.map(key => {
                // Only delete older caches belonging to this game.
                if (
                    key.startsWith("funtrivia-") &&
                    key !== CACHE_NAME
                ) {
                    return caches.delete(key);
                }
            })
        );

        await self.clients.claim();
    })());
});

/* FETCH */
self.addEventListener("fetch", event => {
    const request = event.request;

    // Only handle GET requests.
    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Only handle requests belonging to this GitHub Pages site.
    if (url.origin !== self.location.origin) return;

    /* INDEX.HTML: network first */
    if (url.pathname.endsWith("/index.html") ||
        url.pathname === BASE_PATH) {

        event.respondWith((async () => {
            try {
                const response = await fetch(request);

                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(request, response.clone());
                }

                return response;
            } catch (err) {
                const cached = await caches.match(request);
                return cached || caches.match(BASE_PATH + "index.html");
            }
        })());

        return;
    }

    /* NAVIGATION: cached game fallback */
    if (request.mode === "navigate") {
        event.respondWith((async () => {
            try {
                return await fetch(request);
            } catch (err) {
                return await caches.match(BASE_PATH + "index.html");
            }
        })());

        return;
    }

    /* OTHER GAME FILES: cache first */
    event.respondWith((async () => {
        const cached = await caches.match(request);

        if (cached) return cached;

        return fetch(request);
    })());
});
