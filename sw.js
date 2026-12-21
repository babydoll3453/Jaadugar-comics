/* JAADUGAR — service worker (PWA offline support)
 *
 * Relative-path safe: this file sits at the site root on BOTH hosts
 * (Vercel "/" and GitHub Pages "/Jaadugar-comics/"), so every URL is
 * resolved against the registration scope — never hard-code "/" paths.
 *
 * Bump CACHE_VERSION whenever core assets change; old jaadugar-*
 * caches are deleted on activate. Other apps sharing the same origin
 * (e.g. other GitHub Pages projects) are never touched.
 *
 * NEVER cached / never intercepted:
 *   - non-GET requests (POST etc.)
 *   - cross-origin requests (temp-email API, Instagram, CDNs, ...)
 *   - /admin/ and auth/login paths
 *   - the temporary-email tool page itself (its API is cross-origin,
 *     and skipping the page keeps the tool exactly as it was)
 *   - URLs carrying token/session-like query params
 */
"use strict";

var CACHE_VERSION = "jaadugar-v1";
var CACHE_NAME = CACHE_VERSION;

/* Core shell, relative to the scope (site root). */
var PRECACHE = [
  "./",
  "index.html",
  "offline.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/app.js",
  "assets/favicon.svg",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/maskable-512.png",
  "assets/icons/apple-touch-icon.png"
];

function scopeUrl(path) {
  return new URL(path, self.registration.scope).href;
}

/* Path of a URL relative to the scope, e.g. "stories/" or "admin/".
   Returns null when the URL is outside the scope. */
function relPath(url) {
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return null;
  return url.pathname.slice(scopePath.length);
}

function isNeverCache(url) {
  var rel = relPath(url);
  if (rel === null) return true;
  if (/(^|\/)(admin|auth|login|logout|oauth|signin|signup)(\/|$)/i.test(rel)) return true;
  if (rel.indexOf("tools/temporary-email") === 0) return true;
  if (/[?&](token|auth|sid|session|password|otp)=/i.test(url.search)) return true;
  return false;
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      /* Add one by one: a single missing file must not kill the
         whole install (cache.addAll is all-or-nothing). */
      return Promise.all(PRECACHE.map(function (path) {
        return cache.add(scopeUrl(path)).catch(function () { /* optional */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        /* Only our own old versions — the origin may be shared. */
        if (key.indexOf("jaadugar-") === 0 && key !== CACHE_NAME) {
          return caches.delete(key);
        }
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function putInCache(request, response) {
  if (!response || !response.ok || response.type !== "basic") return response;
  var copy = response.clone();
  caches.open(CACHE_NAME).then(function (cache) {
    cache.put(request, copy).catch(function () { /* quota etc. */ });
  });
  return response;
}

/* HTML pages: fresh first, cached page next, offline page last. */
function networkFirstNavigation(request) {
  return fetch(request).then(function (response) {
    return putInCache(request, response);
  }).catch(function () {
    return caches.match(request, { ignoreSearch: true }).then(function (cached) {
      return cached || caches.match(scopeUrl("offline.html"));
    });
  });
}

/* Content JSON (posts/categories): fresh first so new posts show up
   immediately, cached copy when offline. */
function networkFirst(request) {
  return fetch(request).then(function (response) {
    return putInCache(request, response);
  }).catch(function () {
    return caches.match(request).then(function (cached) {
      if (cached) return cached;
      throw new Error("offline and not cached: " + request.url);
    });
  });
}

/* Static assets (css/js/images/fonts): cache first, then network. */
function cacheFirst(request) {
  return caches.match(request).then(function (cached) {
    if (cached) return cached;
    return fetch(request).then(function (response) {
      return putInCache(request, response);
    });
  });
}

var STATIC_RE = /\.(?:css|js|mjs|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf)$/i;

self.addEventListener("fetch", function (event) {
  var request = event.request;

  /* Only GET, only same-origin. Everything else (POST, temp-email
     API, any cross-origin) goes straight to the network untouched. */
  if (request.method !== "GET") return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (isNeverCache(url)) return;

  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }
  if (/\.json$/i.test(url.pathname) || /\.webmanifest$/i.test(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (STATIC_RE.test(url.pathname) ||
      ["style", "script", "image", "font", "manifest"].indexOf(request.destination) > -1) {
    event.respondWith(cacheFirst(request));
    return;
  }
  /* Anything else same-origin: network first, cache fallback. */
  event.respondWith(networkFirst(request));
});
