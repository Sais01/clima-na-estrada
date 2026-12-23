/* Clima na Estrada — service worker.
   Network-first: a versão nova do app sempre vence quando há internet;
   o cache é só fallback offline do shell (página, scripts locais, ícone). */
"use strict";

var CACHE = "clima-na-estrada-v3";
var SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/icon-maskable.svg",
  "./assets/cidades.js",
  "./assets/map-standalone.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return Promise.all(SHELL.map(function (url) {
          return cache.add(new Request(url, { cache: "reload" })).catch(function () {});
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === CACHE ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // APIs de rota/clima: rede direto, sem cache

  /* no-store/no-cache: o GitHub Pages manda cache HTTP de 10 min e o
     Android pode ficar preso numa versão antiga do app sem isso. */
  var network = request.mode === "navigate"
    ? fetch(request.url, { cache: "no-store", credentials: "same-origin" })
    : fetch(request, { cache: "no-cache" });
  event.respondWith(
    network
      .then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      })
      .catch(function () {
        return caches.match(request, { ignoreSearch: true }).then(function (cached) {
          if (cached) return cached;
          if (request.mode === "navigate") return caches.match("./index.html");
          return new Response("", { status: 504, statusText: "Offline" });
        });
      })
  );
});
