/**
 * Service Worker de la PWA — Enero Claro: Estructura Flexible
 * Scope: "/" (controla el caché offline y la experiencia instalable)
 *
 * Nota anti-conflicto con OneSignal:
 * - Este Service Worker ignora deliberadamente OneSignalSDKWorker.js y cualquier
 *   solicitud hacia cdn.onesignal.com / onesignal.com.
 * - OneSignal se registra con su propio scope aislado ("/onesignal/"), por lo que
 *   ambos Service Workers conviven sin sobrescribirse ni interferir.
 */

const CACHE_NAME = "enero-claro-v1.4.0";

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

  // Solo interceptamos GET
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Nunca interceptar OneSignal ni su worker ni tráfico externo de notificaciones
  if (
    url.hostname.includes("onesignal.com") ||
    url.pathname.includes("OneSignalSDK") ||
    url.pathname.startsWith("/onesignal/")
  ) {
    return;
  }

  // Solo cacheamos recursos del mismo origen (más fuentes Google Fonts opcionales)
  const isSameOrigin = url.origin === self.location.origin;
  const isGoogleFont =
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";

  if (!isSameOrigin && !isGoogleFont) return;

  // Estrategia Network-First para documentos HTML, config.js y data.js
  // (así cualquier cambio en tus textos clínicos se refleja de inmediato si hay red)
  const isDynamicLocal =
    request.mode === "navigate" ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/config.js") ||
    url.pathname.endsWith("/data.js");

  if (isDynamicLocal) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match("/index.html"))
        )
    );
    return;
  }

  // Estrategia Stale-While-Revalidate para CSS, JS, iconos y fuentes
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
