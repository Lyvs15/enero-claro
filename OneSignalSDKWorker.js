/**
 * OneSignal Web SDK v16 Service Worker
 *
 * Registrado en el scope aislado "/onesignal/" desde app.js mediante:
 *   serviceWorkerPath: "OneSignalSDKWorker.js"
 *   serviceWorkerParam: { scope: "/onesignal/" }
 *
 * De esta manera convive sin conflictos con service-worker.js (scope "/").
 */
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
