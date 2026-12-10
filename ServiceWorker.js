/* VERSION: Increase this number for every new game release. */
const CACHE_VERSION = "funtrivia-v4.2.12";
const CACHE_NAME = CACHE_VERSION;
const CACHE_PREFIX = "funtrivia-";

const BASE_PATH = "/Fun-trivia/";

/* Essential files required to run the game. */
const PRECACHE_URLS = [
    BASE_PATH,
    BASE_PATH + "index.html",
    BASE_PATH + "TemplateData/style.css",
    BASE_PATH + "TemplateData/favicon.ico",
    BASE_PATH + "Build/FunTriviaBuild.loader.js",
    BASE_PATH + "Build/FunTriviaBuild.framework.js",
    BASE_PATH + "Build/FunTriviaBuild.data",
    BASE_PATH + "Build/FunTriviaBuild.wasm"
];

/* INSTALL */
self.addEventListener("install", event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);

        try {
            for (const url of PRECACHE_URLS) {
                const response = await fetch(url, {
                    cache: "no-store"
                });

                if (!response.ok) {
                    throw new Error(
                        "Failed to download " + url +
                        " (HTTP " + response.status + ")"
                    );
                }

                await cache.put(url, response);
            }

            /* Activate the new version once all files are ready. */
            await self.skipWaiting();

        } catch (error) {
            await caches.delete(CACHE_NAME);
            console.error("Game update installation failed:", error);
            throw error;
        }
    })());
});

/* ACTIVATE */
self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();

        await Promise.all(
            keys.map(key => {
                if (
                    key.startsWith(CACHE_PREFIX) &&
                    key !== CACHE_NAME
                ) {
                    return caches.delete(key);
                }
            })
        );

        await self.clients.claim();

        console.log("Fun Trivia cache activated:", CACHE_VERSION);
    })());
});

/* FETCH */
self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    /* Only handle this GitHub Pages website. */
    if (url.origin !== self.location.origin) return;
    if (!url.pathname.startsWith(BASE_PATH)) return;

    /* HTML: network first, cached fallback for offline use. */
    if (
        request.mode === "navigate" ||
        url.pathname.endsWith("/index.html") ||
        url.pathname === BASE_PATH
    ) {
        event.respondWith((async () => {
            try {
                const response = await fetch(request, {
                    cache: "no-store"
                });

                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(
                        BASE_PATH + "index.html",
                        response.clone()
                    );
                }

                return response;

            } catch (error) {
                const cache = await caches.open(CACHE_NAME);

                return await cache.match(BASE_PATH + "index.html") ||
                    new Response(
                        "Game unavailable. Please reconnect to the internet.",
                        {
                            status: 503,
                            headers: {
                                "Content-Type": "text/plain"
                            }
                        }
                    );
            }
        })());

        return;
    }

    /* Other files: use this version's cache first. */
    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);

        if (cached) return cached;

        try {
            const response = await fetch(request);

            if (response.ok) {
                await cache.put(request, response.clone());
            }

            return response;

        } catch (error) {
            return new Response("File unavailable offline.", {
                status: 503
            });
        }
    })());
});



2. Our version-numbering rule
