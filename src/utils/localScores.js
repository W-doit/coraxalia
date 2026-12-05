const CACHE = "coraxalia-scores-v1";

function driveDownloadUrl(fileId) {
  const query = `id=${encodeURIComponent(fileId)}&export=download&confirm=t`;
  return `https://drive.usercontent.google.com/download?${query}`;
}

/** Same-origin first (dev proxy / Netlify), then Drive itself. */
function scoreDownloadUrls(fileId) {
  const query = `id=${encodeURIComponent(fileId)}&export=download&confirm=t`;
  return [`/drive-score?${query}`, driveDownloadUrl(fileId)];
}

function cacheRequest(fileId) {
  return new Request(`/local-scores/${fileId}.pdf`);
}

async function readCachedScore(fileId) {
  if (!fileId || !("caches" in window)) return null;
  const cache = await caches.open(CACHE);
  const hit = await cache.match(cacheRequest(fileId));
  if (!hit) return null;
  const buffer = await hit.arrayBuffer();
  if (!buffer.byteLength) return null;
  return new Blob([buffer], { type: "application/pdf" });
}

/** Blob URL for a score already saved on this device, or null. */
export async function openLocalScore(fileId) {
  const blob = await readCachedScore(fileId);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

async function downloadScoreBlob(fileId) {
  if (!fileId) throw new Error("Esta partitura no tiene archivo.");
  if (!("caches" in window)) {
    throw new Error("Este navegador no puede guardar partituras en la app.");
  }

  let buffer = null;
  let lastError = null;
  for (const url of scoreDownloadUrls(fileId)) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        lastError = new Error("No se pudo descargar la partitura.");
        continue;
      }
      const next = await response.arrayBuffer();
      const head = new TextDecoder().decode(next.slice(0, 5));
      if (!head.startsWith("%PDF")) {
        lastError = new Error(
          "Drive no devolvió el PDF. Comprueba que el archivo esté compartido."
        );
        continue;
      }
      buffer = next;
      break;
    } catch (error) {
      lastError = error;
    }
  }
  if (!buffer) {
    throw lastError instanceof Error
      ? lastError
      : new Error("No se pudo descargar la partitura.");
  }

  const blob = new Blob([buffer], { type: "application/pdf" });
  const cache = await caches.open(CACHE);
  await cache.put(
    cacheRequest(fileId),
    new Response(blob, { headers: { "Content-Type": "application/pdf" } })
  );
  return blob;
}

/**
 * Download the Drive PDF into this app's storage.
 * The Drive link itself is left untouched.
 */
export async function saveLocalScore(fileId) {
  const blob = await downloadScoreBlob(fileId);
  return URL.createObjectURL(blob);
}

/** Replace saved scores with the latest Drive file while online. */
export async function refreshSavedScores() {
  if (!("caches" in window) || navigator.onLine === false) return;
  const cache = await caches.open(CACHE);
  const keys = await cache.keys();
  for (const request of keys) {
    const name = decodeURIComponent(
      new URL(request.url).pathname.split("/").pop() || ""
    );
    const fileId = name.replace(/\.pdf$/i, "");
    if (!fileId) continue;
    try {
      await downloadScoreBlob(fileId);
    } catch {
      // Keep the copy already stored on this device.
    }
  }
}
