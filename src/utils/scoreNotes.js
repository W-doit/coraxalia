const DB_NAME = "coraxalia-score-notes";
const STORE = "notes";

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function emptyNotes() {
  return { pages: {}, history: [] };
}

/** Personal marks for one saved score. They stay on this device. */
export async function readScoreNotes(fileId) {
  if (!fileId || !("indexedDB" in window)) return emptyNotes();
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(fileId);
    request.onsuccess = () => {
      const value = request.result;
      resolve(
        value && typeof value === "object"
          ? {
              pages: value.pages || {},
              history: Array.isArray(value.history) ? value.history : [],
            }
          : emptyNotes()
      );
    };
    request.onerror = () => reject(request.error);
  });
}

export async function writeScoreNotes(fileId, notes) {
  if (!fileId || !("indexedDB" in window)) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(
      {
        pages: notes.pages || {},
        history: notes.history || [],
      },
      fileId
    );
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
