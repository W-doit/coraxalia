/* Coraxalia PWA service worker — Netlify / HTTPS */
const CACHE = "coraxalia-shell-v6";
const ICON_CACHE = "choir-icons-v1";
const SCORE_CACHE = "coraxalia-scores-v1";
const CHOIR_ICONS = ["/choir-icon-192.png", "/choir-icon-512.png"];
const PRECACHE = ["/", "/index.html", "/notae-icon.png", "/favicon.ico"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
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
            .filter(
              (key) => key !== CACHE && key !== ICON_CACHE && key !== SCORE_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function serveChoirIcon(request) {
  const cache = await caches.open(ICON_CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  return fetch(request);
}

async function serveManifest(request) {
  const response = await fetch(request);
  try {
    const json = await response.clone().json();
    const cache = await caches.open(ICON_CACHE);
    const brandRes = await cache.match("/choir-brand.json");
    if (brandRes) {
      const brand = await brandRes.json();
      if (brand.name) {
        json.name = brand.name;
        json.short_name = brand.name;
      }
      if (brand.themeColor) json.theme_color = brand.themeColor;
    }
    return new Response(JSON.stringify(json), {
      headers: { "Content-Type": "application/manifest+json" },
    });
  } catch {
    return response;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache API / auth traffic
  if (
    url.hostname.includes("supabase.co") ||
    url.pathname.startsWith("/auth")
  ) {
    return;
  }

  if (url.origin === self.location.origin && url.pathname === "/manifest.json") {
    event.respondWith(serveManifest(request));
    return;
  }

  if (url.origin === self.location.origin && CHOIR_ICONS.includes(url.pathname)) {
    event.respondWith(serveChoirIcon(request));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith("/local-scores/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) => hit || new Response("Not saved", { status: 404 })
      )
    );
    return;
  }

  // SPA navigations: latest page online, saved shell when the reload has no network
  if (request.mode === "navigate") {
    event.respondWith(serveNavigation(request));
    return;
  }

  // Same-origin static: saved file when the network fails
  if (url.origin === self.location.origin) {
    event.respondWith(serveStatic(request));
  }
});

async function serveAppShell() {
  const cache = await caches.open(CACHE);
  const keys = ["/", "/index.html", "/app"];
  for (const key of keys) {
    const hit = await cache.match(key);
    if (hit) return hit;
  }
  return new Response(
    "<!doctype html><meta charset=utf-8><p style=\"font-family:sans-serif;padding:24px\">Sin conexión. Cierra la app y ábrela de nuevo.</p>",
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

async function serveNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put("/index.html", response.clone());
      await cache.put("/", response.clone());
    }
    return response;
  } catch {
    return serveAppShell();
  }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/app";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const open = clients.find((client) => client.url.startsWith(self.location.origin));
      if (open) return open.focus();
      return self.clients.openWindow(target);
    })
  );
});

async function serveStatic(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
}
