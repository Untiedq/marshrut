const scope = self.registration.scope;
const cachePrefix = "marshrut:" + scope + ":";
const cacheName = cachePrefix + "personal-1.4.22";
const assets = [
    "./languages.js", "./sheet-scan.js", "./contacts.js", "./ocr-data.js", "./ocr-license.txt",
    "./", "./index.html", "./app.js", "./release.js", "./link-import.js", "./favicon-32.png", "./theme.css", "./seed-data.js",
    "./client-import-template.xlsx", "./manifest.webmanifest",
    "./icon.svg", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"
];

self.addEventListener("install", event => {
    event.waitUntil((async () => {
        const cache = await caches.open(cacheName);
        await cache.addAll(assets.map(path => new Request(new URL(path, scope), {cache: "reload"})));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        for (const key of await caches.keys()) {
            if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
        }
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET" || !request.url.startsWith(scope)) return;
    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
            return await fetch(request);
        } catch (error) {
            if (request.mode === "navigate") {
                const page = await cache.match(new URL("index.html", scope));
                if (page) return page;
            }
            throw error;
        }
    })());
});
