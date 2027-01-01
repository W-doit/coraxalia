import { supabase } from "../supabase/client";
import {
  events,
  rehearsals,
  isCurrentOrUpcoming,
  isUpcomingRehearsal,
  sortByWhen,
} from "../data/coraxaliaSchedule";
import { loadChoirScope } from "./choirScope";

export function parseRepertoire(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(Boolean);
  } catch {
    /* plain comma list from the old form */
  }
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function dayKey(date) {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";
  return value.toDateString();
}

function sameSlot(a, b) {
  const left = String(a?.title || "").trim().toLowerCase();
  const right = String(b?.title || "").trim().toLowerCase();
  if (!left || left !== right) return false;
  if (!a?.date || !b?.date) return true;
  return dayKey(a.date) === dayKey(b.date);
}

function fromDatabase(row, kind, jsItem) {
  const repertoire = parseRepertoire(row.repertoire);
  return {
    ...(jsItem || {}),
    id: row.id,
    title: row.title || jsItem?.title || (kind === "rehearsal" ? "Ensayo" : "Concierto"),
    date: row.date || jsItem?.date,
    description: row.description ?? jsItem?.description ?? "",
    notes: row.description || jsItem?.notes || "",
    venue: row.venue ?? jsItem?.venue ?? "",
    address: row.address ?? jsItem?.address ?? "",
    location: row.location ?? jsItem?.location ?? "",
    repertoire: repertoire.length ? repertoire : jsItem?.repertoire || [],
    schedule_locked: Boolean(row.schedule_locked),
    type: kind,
    kind,
  };
}

function mergeKind(jsItems, dbRows, kind) {
  const rows = dbRows || [];
  const used = new Set();
  const kept = jsItems
    .filter((item) =>
      kind === "rehearsal" ? isUpcomingRehearsal(item) : isCurrentOrUpcoming(item.date)
    )
    .map((item) => {
      const row = rows.find((candidate) => sameSlot(candidate, item));
      if (row?.schedule_locked) {
        used.add(row.id);
        return fromDatabase(row, kind, item);
      }
      return { ...item, type: item.type || kind, kind: item.kind || kind };
    });
  const extras = rows
    .filter(
      (row) =>
        row?.date &&
        isCurrentOrUpcoming(row.date) &&
        !used.has(row.id) &&
        !jsItems.some((item) => sameSlot(item, row))
    )
    .map((row) => fromDatabase(row, kind));
  return sortByWhen([...kept, ...extras]);
}

export function mergeProgramme({
  jsEvents = events,
  jsRehearsals = rehearsals,
  dbConcerts = [],
  dbRehearsals = [],
} = {}) {
  return {
    events: mergeKind(jsEvents, dbConcerts, "event"),
    rehearsals: mergeKind(jsRehearsals, dbRehearsals, "rehearsal"),
  };
}

export async function fetchChoirProgramme(choirId) {
  if (!choirId) {
    return mergeProgramme({ jsEvents: [], jsRehearsals: [] });
  }
  const scope = await loadChoirScope(supabase, choirId);
  const [concertRes, rehearsalRes] = await Promise.all([
    supabase
      .from("concerts")
      .select("*")
      .eq("choir_id", choirId)
      .eq("is_cancelled", false),
    supabase.from("rehearsals").select("*").eq("choir_id", choirId),
  ]);
  return mergeProgramme({
    jsEvents: scope.isCoraxalia ? events : [],
    jsRehearsals: scope.isCoraxalia ? rehearsals : [],
    dbConcerts: concertRes.error ? [] : concertRes.data || [],
    dbRehearsals: rehearsalRes.error ? [] : rehearsalRes.data || [],
  });
}

export function programmeList(merged) {
  return [...merged.rehearsals, ...merged.events]
    .filter((item) => Array.isArray(item.repertoire) && item.repertoire.length > 0)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}
