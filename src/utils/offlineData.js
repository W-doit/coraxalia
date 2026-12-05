import { refreshSavedScores } from "./localScores";

const DB_NAME = "coraxalia-data";
const STORE = "responses";
const MAX_BODY = 1500000;

export const DATA_REFRESH_EVENT = "coraxalia-data-refresh";
export const SCORES_REFRESH_EVENT = "coraxalia-scores-refresh";

function decodeBase64Url(value) {
  const base = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base.length % 4 === 0 ? "" : "=".repeat(4 - (base.length % 4));
  return atob(base + pad);
}

function userIdFromHeaders(headers) {
  const token = (headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const part = token.split(".")[1];
  if (!part) return "anon";
  try {
    const json = JSON.parse(decodeBase64Url(part));
    return json.sub || "anon";
  } catch {
    return "anon";
  }
}

function cacheKey(url, headers) {
  const accept = headers.get("accept") || "";
  const prefer = headers.get("prefer") || "";
  return `${userIdFromHeaders(headers)}\n${accept}\n${prefer}\n${url}`;
}

function peek(input, init) {
  if (input instanceof Request) {
    return {
      url: input.url,
      method: (init?.method || input.method || "GET").toUpperCase(),
      headers: new Headers(init?.headers || input.headers),
    };
  }
  return {
    url: new URL(String(input), window.location.origin).href,
    method: (init?.method || "GET").toUpperCase(),
    headers: new Headers(init?.headers || {}),
  };
}

function isChoirDataRead(url, method) {
  if (method !== "GET") return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.endsWith(".supabase.co") &&
      parsed.pathname.includes("/rest/v1/")
    );
  } catch {
    return false;
  }
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

let databasePromise;
function database() {
  if (!databasePromise) {
    databasePromise = openDb().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

function idbGet(key) {
  return database().then(
    (db) =>
      new Promise((resolve, reject) => {
        const request = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      })
  );
}

function idbPut(key, value) {
  return database().then(
    (db) =>
      new Promise((resolve, reject) => {
        const request = db
          .transaction(STORE, "readwrite")
          .objectStore(STORE)
          .put(value, key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      })
  );
}

function replay(record) {
  return new Response(record.body, {
    status: record.status,
    statusText: record.statusText,
    headers: record.headers,
  });
}

async function readCached(key) {
  try {
    const record = await idbGet(key);
    if (!record || typeof record.body !== "string") return null;
    return replay(record);
  } catch {
    return null;
  }
}

async function remember(key, response) {
  try {
    const copy = response.clone();
    const body = await copy.text();
    if (body.length > MAX_BODY) return;
    const headers = [];
    copy.headers.forEach((value, name) => {
      if (name === "content-encoding" || name === "content-length") return;
      headers.push([name, value]);
    });
    await idbPut(key, {
      status: response.status,
      statusText: response.statusText,
      headers,
      body,
      savedAt: Date.now(),
    });
  } catch {
    // A failed write still leaves the live response usable.
  }
}

async function offlineFetch(original, input, init) {
  const request = peek(input, init);
  if (!isChoirDataRead(request.url, request.method)) {
    return original(input, init);
  }

  const key = cacheKey(request.url, request.headers);
  if (navigator.onLine === false) {
    const cached = await readCached(key);
    if (cached) return cached;
  }

  try {
    const response = await original(input, init);
    if (response.ok) remember(key, response);
    return response;
  } catch (error) {
    const cached = await readCached(key);
    if (cached) return cached;
    throw error;
  }
}

export function installOfflineFetch() {
  if (typeof window === "undefined" || window.__coraxaliaOfflineFetch) return;
  window.__coraxaliaOfflineFetch = true;

  const original = window.fetch.bind(window);
  window.fetch = (input, init) => offlineFetch(original, input, init);

  window.addEventListener("online", () => {
    window.dispatchEvent(new Event(DATA_REFRESH_EVENT));
    refreshSavedScores()
      .catch(() => {})
      .finally(() => {
        window.dispatchEvent(new Event(SCORES_REFRESH_EVENT));
      });
  });
}

installOfflineFetch();
