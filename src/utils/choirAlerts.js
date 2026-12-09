import { events as scheduleEvents } from "../data/coraxaliaSchedule";

const OWN_KEY = "coraxalia_own_alerts";

function storageKey(userId) {
  return `coraxalia_alerts_${userId}`;
}

function readJson(raw) {
  try {
    return JSON.parse(raw || "null");
  } catch {
    return null;
  }
}

function titleKey(value) {
  return String(value || "").trim().toLowerCase();
}

function ownBag() {
  if (typeof sessionStorage === "undefined") return { pieces: [], concerts: [] };
  return readJson(sessionStorage.getItem(OWN_KEY)) || { pieces: [], concerts: [] };
}

export function rememberOwnAlert(kind, value) {
  if (!value || typeof sessionStorage === "undefined") return;
  const bag = ownBag();
  const list = Array.isArray(bag[kind]) ? bag[kind] : [];
  list.push(String(value));
  bag[kind] = list;
  sessionStorage.setItem(OWN_KEY, JSON.stringify(bag));
}

function isScheduleConcert(concert) {
  const title = titleKey(concert?.title);
  return scheduleEvents.some((item) => titleKey(item.title) === title);
}

export function loadAlertState(userId) {
  if (!userId || typeof localStorage === "undefined") return null;
  return readJson(localStorage.getItem(storageKey(userId)));
}

function saveAlertState(userId, state) {
  localStorage.setItem(storageKey(userId), JSON.stringify(state));
}

export function clearChoirAlerts(userId, kind) {
  const state = loadAlertState(userId);
  if (!state) return;
  if (kind === "pieces" || kind === "all") state.unreadPieces = [];
  if (kind === "concerts" || kind === "all") state.unreadConcerts = [];
  saveAlertState(userId, state);
  window.dispatchEvent(new Event("choir-alerts"));
}

/**
 * First visit only records what already exists.
 * Later rows, except the schedule and the item this user just added, become unread.
 */
export function diffChoirAlerts({ state, pieces, concerts, userId }) {
  const pieceIds = (pieces || []).map((row) => row.id).filter(Boolean);
  const concertIds = (concerts || []).map((row) => row.id).filter(Boolean);
  const own = ownBag();
  const ownPieces = new Set((own.pieces || []).map(String));
  const ownConcerts = new Set((own.concerts || []).map(titleKey));

  if (!state?.primed) {
    return {
      primed: true,
      seenPieces: pieceIds,
      seenConcerts: concertIds,
      unreadPieces: [],
      unreadConcerts: [],
      freshPieces: [],
      freshConcerts: [],
    };
  }

  const seenPieces = new Set(state.seenPieces || []);
  const seenConcerts = new Set(state.seenConcerts || []);
  const freshPieces = (pieces || []).filter(
    (row) =>
      row.id &&
      !seenPieces.has(row.id) &&
      row.created_by !== userId &&
      !ownPieces.has(String(row.id)) &&
      !ownPieces.has(titleKey(row.title))
  );
  const freshConcerts = (concerts || []).filter(
    (row) =>
      row.id &&
      !row.is_cancelled &&
      !seenConcerts.has(row.id) &&
      !isScheduleConcert(row) &&
      !ownConcerts.has(titleKey(row.title))
  );

  const unique = (list) => {
    const ids = new Set();
    return list.filter((row) => {
      if (!row?.id || ids.has(row.id)) return false;
      ids.add(row.id);
      return true;
    });
  };

  return {
    primed: true,
    seenPieces: [...new Set([...seenPieces, ...pieceIds])],
    seenConcerts: [...new Set([...seenConcerts, ...concertIds])],
    unreadPieces: unique([
      ...(state.unreadPieces || []).filter((row) => pieceIds.includes(row.id)),
      ...freshPieces.map((row) => ({ id: row.id, title: row.title })),
    ]),
    unreadConcerts: unique([
      ...(state.unreadConcerts || []).filter((row) => concertIds.includes(row.id)),
      ...freshConcerts.map((row) => ({ id: row.id, title: row.title })),
    ]),
    freshPieces: freshPieces.map((row) => ({ id: row.id, title: row.title })),
    freshConcerts: freshConcerts.map((row) => ({ id: row.id, title: row.title })),
  };
}

export async function checkChoirAlerts(supabase, userId) {
  if (!supabase || !userId || (typeof navigator !== "undefined" && navigator.onLine === false)) {
    return loadAlertState(userId);
  }

  const { data: profile } = await supabase
    .from("users")
    .select("choir_id, role")
    .eq("id", userId)
    .maybeSingle();
  const choirId = profile?.choir_id;
  if (!choirId) return null;

  const [{ data: pieces }, { data: concerts }] = await Promise.all([
    supabase
      .from("repertoire_pieces")
      .select("id, title, created_by, created_at")
      .eq("choir_id", choirId)
      .order("created_at", { ascending: false }),
    supabase
      .from("concerts")
      .select("id, title, date, created_at, is_cancelled")
      .eq("choir_id", choirId)
      .order("created_at", { ascending: false }),
  ]);

  const next = diffChoirAlerts({
    state: loadAlertState(userId),
    pieces: pieces || [],
    concerts: concerts || [],
    userId,
  });
  saveAlertState(userId, next);
  return next;
}

export async function popChoirNotification({ title, body, tag }) {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  if (Notification.permission !== "granted") return;
  const options = {
    body,
    tag,
    icon: "/notae-icon.png",
    data: { url: "/app" },
  };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.showNotification) {
      await registration.showNotification(title, options);
      return;
    }
  } catch {
    /* Fall through to the page notification. */
  }
  try {
    new Notification(title, options);
  } catch {
    /* The in-app banner still shows. */
  }
}

export function requestAlertPermission() {
  if (typeof Notification === "undefined") return Promise.resolve("denied");
  if (Notification.permission !== "default") return Promise.resolve(Notification.permission);
  return Notification.requestPermission();
}
