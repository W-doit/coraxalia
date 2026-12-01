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
        setInterval(() => reg.update(), 60 * 60 * 1000);
      })
      .catch((err) => {
        console.warn("SW registration failed:", err);
      });

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register);
}

/**
 * Keep the real /manifest.json (required for Chrome install).
 * Blob manifests break beforeinstallprompt on Android.
 * Only refresh theme / title branding here.
 */
export function applyChoirManifest({ name = "Coraxalia", themeColor = "#f97316" } = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  let link = document.querySelector('link[rel="manifest"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "manifest";
    document.head.appendChild(link);
  }
  // Always point at the static installable manifest (undo any old blob: href)
  if (link.dataset.blobUrl) {
    URL.revokeObjectURL(link.dataset.blobUrl);
    delete link.dataset.blobUrl;
  }
  link.href = `${process.env.PUBLIC_URL || ""}/manifest.json`;

  let theme = document.querySelector('meta[name="theme-color"]');
  if (!theme) {
    theme = document.createElement("meta");
    theme.name = "theme-color";
    document.head.appendChild(theme);
  }
  theme.content = themeColor;

  let appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (!appleTitle) {
    appleTitle = document.createElement("meta");
    appleTitle.name = "apple-mobile-web-app-title";
    document.head.appendChild(appleTitle);
  }
  appleTitle.content = name;

  document.title = name;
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
