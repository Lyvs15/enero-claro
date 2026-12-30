/**
 * Service Worker de la PWA — Enero Claro: Estructura Flexible
 * Scope: "/" (controla el caché offline y la experiencia instalable)
 *
 * Estrategia Network-First (v2.0.0):
 * - Para archivos .html, .css, .js y navegación, intenta siempre descargar la
 *   versión más reciente de la red (actualizando caché al vuelo) y solo usa
 *   caché si el dispositivo está sin conexión.
 * - Ignora deliberadamente OneSignalSDKWorker.js y tráfico de onesignal.com
 *   para convivir sin conflictos con OneSignal (scope "/onesignal/").
 */

const CACHE_NAME = "enero-claro-v3.0.0";

const APP_SHELL_ASSETS = [
  "/",
  "/index.html",
  "/styles.css",
  "/config.js",
  "/data.js",
  "/app.js",
  "/manifest.json",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Nunca interceptar OneSignal, rutas /api/* ni el panel privado /admin.html
  if (
    url.hostname.includes("onesignal.com") ||
    url.pathname.includes("OneSignalSDK") ||
    url.pathname.startsWith("/onesignal/") ||
    url.pathname.startsWith("/api/") ||
    url.pathname === "/admin.html" ||
    url.pathname === "/admin"
  ) {
    return;
  }

  const isSameOrigin = url.origin === self.location.origin;
  const isGoogleFont =
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";

  if (!isSameOrigin && !isGoogleFont) return;

  // Network-First para HTML, CSS, JS y manifest (actualizaciones instantáneas)
  const isCoreCode =
    request.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".json");

  if (isSameOrigin && isCoreCode) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || (request.mode === "navigate" ? caches.match("/index.html") : undefined))
        )
    );
    return;
  }

  // Stale-While-Revalidate para íconos e imágenes estáticas / Google Fonts
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
