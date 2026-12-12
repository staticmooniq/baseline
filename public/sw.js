const CACHE_NAME = "idkstock-shell-v2";
const SHELL_URLS = ["/", "/manifest.webmanifest", "/icons/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_URLS))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isLocalhost =
    url.hostname === "localhost" || url.hostname === "127.0.0.1";
  // Never cache authenticated API calls, live market streams, or dev bundles
  if (isLocalhost || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          caches.match("/") ||
          new Response(
            '<!doctype html><html><body style="background:#0b0c0e;color:#f4f5f7;font-family:sans-serif;padding:2rem;"><h1>You are offline</h1><p>Check your connection and try refreshing. Your learning progress and virtual portfolio are safe.</p></body></html>',
            { headers: { "Content-Type": "text/html" } }
          )
      )
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (
            response.ok &&
            (url.pathname.startsWith("/_next/static/") ||
              url.pathname.startsWith("/icons/"))
          ) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match("/") || new Response("", { status: 503 }));
    })
  );
});
