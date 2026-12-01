function isSecureContextForPwa() {
  if (typeof window === "undefined") return false;
  const { protocol, hostname } = window.location;
  return (
    protocol === "https:" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
}

export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (!isSecureContextForPwa()) {
    console.warn("PWA: service worker needs HTTPS (Netlify provides this).");
    return;
  }

  const swUrl = `${process.env.PUBLIC_URL || ""}/sw.js`;

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(swUrl, { scope: "/" })
      .then((reg) => {
        // Pick up new SW versions after Netlify deploys
        reg.update();
        setInterval(() => reg.update(), 60 * 60 * 1000);
      })
      .catch((err) => {
        console.warn("SW registration failed:", err);
      });
  });
}

/** Choir-branded manifest for home-screen install (works on Netlify HTTPS). */
export function applyChoirManifest({ name = "Coraxalia", themeColor = "#f97316" } = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const origin = window.location.origin;
  const manifest = {
    id: `${origin}/app`,
    short_name: name,
    name,
    description: `App del coro ${name}`,
    icons: [
      {
        src: `${origin}/logo192.png`,
        type: "image/png",
        sizes: "192x192",
        purpose: "any",
      },
      {
        src: `${origin}/logo512.png`,
        type: "image/png",
        sizes: "512x512",
        purpose: "any maskable",
      },
    ],
    start_url: `${origin}/app?source=pwa`,
    scope: `${origin}/`,
    display: "standalone",
    orientation: "portrait-primary",
    theme_color: themeColor,
    background_color: "#fff7ed",
    categories: ["music", "lifestyle"],
  };

  const blob = new Blob([JSON.stringify(manifest)], {
    type: "application/manifest+json",
  });
  const url = URL.createObjectURL(blob);

  let link = document.querySelector('link[rel="manifest"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "manifest";
    document.head.appendChild(link);
  } else if (link.dataset.blobUrl) {
    URL.revokeObjectURL(link.dataset.blobUrl);
  }
  link.href = url;
  link.dataset.blobUrl = url;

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
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}
