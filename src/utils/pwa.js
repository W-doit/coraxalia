function isSecureContextForPwa() {
  if (typeof window === "undefined") return false;
  const { protocol, hostname } = window.location;
  return (
    protocol === "https:" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
}

/** Captured as early as possible — beforeinstallprompt often fires before React mounts. */
let deferredInstallPrompt = null;
const installPromptListeners = new Set();

export function getDeferredInstallPrompt() {
  return deferredInstallPrompt;
}

export function clearDeferredInstallPrompt() {
  deferredInstallPrompt = null;
}

export function onInstallPromptChange(listener) {
  installPromptListeners.add(listener);
  return () => installPromptListeners.delete(listener);
}

function notifyInstallPromptListeners() {
  installPromptListeners.forEach((fn) => {
    try {
      fn(deferredInstallPrompt);
    } catch {
      /* ignore */
    }
  });
}

/**
 * Must run at app bootstrap (index.js), not only inside dashboard hooks.
 * Android Chrome fires beforeinstallprompt once; if nobody listens, Install does nothing.
 */
export function captureInstallPromptEarly() {
  if (typeof window === "undefined") return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    notifyInstallPromptListeners();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    notifyInstallPromptListeners();
  });
}

const SHELL_CACHE = "coraxalia-shell-v6";

/** Keep the page files on the device so an offline reload can open again. */
export async function warmAppShell() {
  if (typeof window === "undefined" || !("caches" in window) || !navigator.onLine) return;
  const cache = await caches.open(SHELL_CACHE);
  const urls = new Set([
    "/",
    "/index.html",
    "/notae-icon.png",
    "/favicon.ico",
    "/pdf.worker.min.js",
    window.location.pathname,
  ]);
  document.querySelectorAll("script[src], link[rel='stylesheet'][href]").forEach((el) => {
    const href = el.src || el.href;
    if (href && href.startsWith(window.location.origin)) urls.add(href);
  });
  await Promise.all(
    [...urls].map(async (url) => {
      try {
        const response = await fetch(url);
        if (response.ok) await cache.put(url, response);
      } catch {
        /* A missing file should not block the rest of the shell. */
      }
    })
  );
}

/** Pull-down reload is a full page load. Offline, that load can come back blank. */
export function blockOfflineReload() {
  if (typeof window === "undefined") return;

  const apply = () => {
    document.documentElement.classList.toggle("offline-lock", !navigator.onLine);
  };
  apply();
  window.addEventListener("online", () => {
    apply();
    warmAppShell();
  });
  window.addEventListener("offline", apply);

  let startY = 0;
  document.addEventListener(
    "touchstart",
    (event) => {
      startY = event.touches[0]?.clientY || 0;
    },
    { passive: true }
  );
  document.addEventListener(
    "touchmove",
    (event) => {
      if (navigator.onLine) return;
      const y = event.touches[0]?.clientY || 0;
      if (y <= startY) return;
      let node = event.target;
      while (node && node !== document.body) {
        if (node.scrollTop > 0) return;
        node = node.parentElement;
      }
      if ((document.scrollingElement?.scrollTop || 0) > 0) return;
      event.preventDefault();
    },
    { passive: false }
  );
}

export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (!isSecureContextForPwa()) {
    console.warn("PWA: service worker needs HTTPS (Netlify provides this).");
    return;
  }

  const swUrl = `${process.env.PUBLIC_URL || ""}/sw.js`;

  // Register ASAP (don't wait for window load) so installability unlocks sooner
  const register = () =>
    navigator.serviceWorker
      .register(swUrl, { scope: "/" })
      .then((reg) => {
        reg.update();
        warmAppShell();
        setInterval(() => reg.update(), 60 * 60 * 1000);
      })
      .catch((err) => {
        console.warn("SW registration failed:", err);
      });

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register);
}

const PUBLIC = process.env.PUBLIC_URL || "";
export const CHOIR_ICON_CACHE = "choir-icons-v1";

function setHeadLink(rel, href) {
  let link = document.querySelector(`link[rel="${rel}"]`);
  if (!href) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.href = href;
}

function setMeta(name, content) {
  let meta = document.querySelector(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = name;
    document.head.appendChild(meta);
  }
  meta.content = content;
}

/** Public site (Notae landing, login, register): tab shows the Notae mark. */
export function applyNotaeBranding() {
  if (typeof document === "undefined") return;
  document.title = "Notae";
  setHeadLink("icon", `${PUBLIC}/notae-icon.png`);
  setHeadLink("apple-touch-icon", `${PUBLIC}/notae-icon.png`);
  setMeta("apple-mobile-web-app-title", "Notae");
  setMeta("theme-color", "#111111");
  // The installable manifest belongs to the choir app, not the public site.
  setHeadLink("manifest", null);
}

async function cacheChoirIcons(logoUrl, name, themeColor) {
  if (!("caches" in window)) return;
  const cache = await caches.open(CHOIR_ICON_CACHE);
  await cache.put(
    `${PUBLIC}/choir-brand.json`,
    new Response(JSON.stringify({ name, themeColor: themeColor || "" }), {
      headers: { "Content-Type": "application/json" },
    })
  );
  if (!logoUrl) return;

  const res = await fetch(logoUrl, { mode: "cors", credentials: "omit" });
  if (!res.ok) return;
  const bitmap = await createImageBitmap(await res.blob());

  for (const size of [192, 512]) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    const scale = Math.max(size / bitmap.width, size / bitmap.height);
    const w = bitmap.width * scale;
    const h = bitmap.height * scale;
    ctx.drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h);
    const png = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!png) continue;
    await cache.put(
      `${PUBLIC}/choir-icon-${size}.png`,
      new Response(png, { headers: { "Content-Type": "image/png" } })
    );
  }
}

/** Home-screen label: Notae-Coraxalia, Notae-lala, and so on. */
export function installedAppName(choirName) {
  const choir = String(choirName || "").trim();
  if (!choir) return "Notae";
  if (/^notae\b/i.test(choir)) return choir;
  return `Notae-${choir}`;
}

/**
 * Choir app tab + install icon.
 * The manifest stays a real /manifest.json (blob manifests break install on Android).
 * Icons are prepared in Cache Storage first, then the manifest link is attached
 * so Chrome picks up the choir picture rather than a placeholder.
 */
export async function applyChoirManifest({
  name = "Coraxalia",
  themeColor = "#f97316",
  logoUrl = "",
} = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const label = installedAppName(name);
  document.title = label;
  setMeta("theme-color", themeColor);
  setMeta("apple-mobile-web-app-title", label);

  try {
    await cacheChoirIcons(logoUrl, label, themeColor);
  } catch (err) {
    console.warn("Could not prepare choir icon:", err);
  }

  const version = encodeURIComponent(logoUrl || name);
  const tabIcon = logoUrl
    ? `${PUBLIC}/choir-icon-512.png?v=${version}`
    : `${PUBLIC}/notae-icon.png`;
  setHeadLink("icon", tabIcon);
  setHeadLink("apple-touch-icon", tabIcon);
  setHeadLink("manifest", `${PUBLIC}/manifest.json?v=${version}`);
}

export function isStandaloneDisplay() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

export function isIos() {
  const ua = window.navigator.userAgent || "";
  const iPadOs =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/i.test(ua) || iPadOs;
}

export function isAndroid() {
  return /android/i.test(window.navigator.userAgent || "");
}

/** True when the OS/browser cannot use beforeinstallprompt. */
export function needsManualInstall() {
  if (typeof window === "undefined") return false;
  if (isIos()) return true;
  const ua = window.navigator.userAgent || "";
  const isSafari =
    /safari/i.test(ua) &&
    !/chrome|crios|chromium|edg|firefox|fxios|android/i.test(ua);
  return isSafari;
}
