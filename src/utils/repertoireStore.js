import { scoresCatalog } from "../data/scores";
import { supabase } from "../supabase/client";
import { loadChoirScope } from "./choirScope";

const PIECES_KEY = "coraxalia_repertoire_pieces_v1";
const NOTES_KEY = "coraxalia_piece_notes_v1";

function titleKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function sortByTitle(pieces) {
  return [...pieces].sort((a, b) =>
    String(a.title).localeCompare(String(b.title), "es", { sensitivity: "base" })
  );
}

function readLocal(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export async function getChoirIdForCurrentUser() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    return { userId: null, choirId: null, isAdmin: false };
  }
  const { data } = await supabase
    .from("users")
    .select("choir_id, role, id")
    .eq("id", user.id)
    .maybeSingle();
  return {
    userId: user.id,
    choirId: data?.choir_id || null,
    isAdmin: data?.role === "admin" || data?.role === "director",
  };
}

let seedInFlight = null;

function catalogCategory(title) {
  const key = titleKey(title);
  const score = scoresCatalog.find((item) => titleKey(item.title) === key);
  return score?.category || "";
}

function withCatalogCategory(pieces) {
  return pieces.map((piece) => {
    const category = catalogCategory(piece.title);
    if (!category || category === piece.category) return piece;
    return { ...piece, category };
  });
}

function catalogPieceRow(score, choirId) {
  return {
    id: `catalog-${titleKey(score.title).replace(/\s+/g, "-")}`,
    choir_id: choirId,
    category: score.category,
    title: score.title,
    composer: score.composer || "",
    drive_file_url: score.scoreUrl,
    created_at: null,
    created_by: null,
  };
}

function withCatalogScoreUrl(pieces) {
  return pieces.map((piece) => {
    if (piece.drive_file_url) return piece;
    const score = scoresCatalog.find(
      (item) => titleKey(item.title) === titleKey(piece.title)
    );
    if (!score?.scoreUrl) return piece;
    return { ...piece, drive_file_url: score.scoreUrl };
  });
}

function withMissingCatalog(pieces, choirId, includeCatalog) {
  const filled = includeCatalog ? withCatalogScoreUrl(pieces) : pieces;
  if (!includeCatalog) return filled;
  const seen = new Set(filled.map((piece) => titleKey(piece.title)));
  const extra = scoresCatalog
    .filter((score) => score.scoreUrl && !seen.has(titleKey(score.title)))
    .map((score) => catalogPieceRow(score, choirId));
  return extra.length ? [...filled, ...extra] : filled;
}

function dedupeByTitle(pieces) {
  const seen = new Set();
  const out = [];
  for (const piece of pieces) {
    const key = titleKey(piece.title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(piece);
  }
  return out;
}

function seedLocalCatalog(userId) {
  const seeded = [];
  const local = readLocal(PIECES_KEY);
  const existing = new Set(local.map((p) => titleKey(p.title)));
  for (const score of scoresCatalog) {
    if (!score.scoreUrl || existing.has(titleKey(score.title))) continue;
    const row = {
      id: crypto.randomUUID(),
      choir_id: null,
      category: score.category,
      title: score.title,
      composer: score.composer || "",
      drive_file_url: score.scoreUrl,
      created_at: new Date().toISOString(),
      created_by: userId || null,
    };
    local.push(row);
    seeded.push(row);
  }
  if (seeded.length) writeLocal(PIECES_KEY, local);
  return { seeded, source: "local" };
}

/**
 * Insert catalog scores that are missing for this choir.
 * Safe to call repeatedly — skips titles that already exist.
 */
export async function seedCatalogPieces({ choirId, userId, isAdmin = false } = {}) {
  if (seedInFlight) return seedInFlight;

  seedInFlight = (async () => {
    if (!choirId) return { seeded: [], source: "local" };

    const scope = await loadChoirScope(supabase, choirId);
    if (!scope.isCoraxalia) return { seeded: [], source: "supabase" };

    const { data: existingRows, error: listError } = await supabase
      .from("repertoire_pieces")
      .select("id, title, category, created_at")
      .eq("choir_id", choirId)
      .order("created_at", { ascending: true });

    if (listError) return seedLocalCatalog(userId);

    // Drop accidental duplicate titles (e.g. Strict Mode double-seed)
    const deleteIds = [];
    const seenTitles = new Set();
    for (const row of existingRows || []) {
      const key = titleKey(row.title);
      if (seenTitles.has(key)) deleteIds.push(row.id);
      else seenTitles.add(key);
    }
    if (deleteIds.length) {
      await supabase.from("repertoire_pieces").delete().in("id", deleteIds);
    }

    if (isAdmin) {
      const misplaced = (existingRows || []).filter((row) => {
        const category = catalogCategory(row.title);
        return category && category !== row.category && !deleteIds.includes(row.id);
      });
      await Promise.all(
        misplaced.map((row) =>
          supabase
            .from("repertoire_pieces")
            .update({ category: catalogCategory(row.title) })
            .eq("id", row.id)
        )
      );
    }

    const toInsert = scoresCatalog
      .filter((s) => s.scoreUrl && !seenTitles.has(titleKey(s.title)))
      .map((s) => ({
        choir_id: choirId,
        category: s.category,
        title: s.title,
        composer: s.composer || "",
        drive_file_url: s.scoreUrl,
        created_by: userId || null,
      }));

    if (!toInsert.length) return { seeded: [], source: "supabase" };

    const { data, error } = await supabase
      .from("repertoire_pieces")
      .insert(toInsert)
      .select("*");

    if (error) return seedLocalCatalog(userId);

    return { seeded: data || [], source: "supabase" };
  })().finally(() => {
    seedInFlight = null;
  });

  return seedInFlight;
}

export async function listPieces(choirId, category) {
  const scope = choirId ? await loadChoirScope(supabase, choirId) : { isCoraxalia: false };
  if (choirId) {
    const { data, error } = await supabase
      .from("repertoire_pieces")
      .select("*")
      .eq("choir_id", choirId)
      .order("title");
    if (!error && data && data.length > 0) {
      let pieces = withMissingCatalog(
        scope.isCoraxalia ? withCatalogCategory(dedupeByTitle(data)) : dedupeByTitle(data),
        choirId,
        scope.isCoraxalia
      );
      if (category) pieces = pieces.filter((piece) => piece.category === category);
      return { pieces: sortByTitle(pieces), source: "supabase" };
    }
  }

  let pieces = readLocal(PIECES_KEY).filter(
    (p) => choirId && p.choir_id === choirId
  );
  if (scope.isCoraxalia) pieces = withCatalogCategory(pieces);
  if (category) pieces = pieces.filter((p) => p.category === category);

  pieces = withMissingCatalog(pieces, choirId, scope.isCoraxalia);
  if (category) pieces = pieces.filter((piece) => piece.category === category);

  return { pieces: sortByTitle(dedupeByTitle(pieces)), source: "local" };
}

export async function addPiece({
  choirId,
  userId,
  category,
  title,
  composer,
  drive_file_url,
  audios = {},
}) {
  const row = {
    id: crypto.randomUUID(),
    choir_id: choirId,
    category,
    title,
    composer: composer || "",
    drive_file_url,
    audios,
    created_at: new Date().toISOString(),
    created_by: userId,
  };

  if (choirId) {
    const payload = {
      choir_id: choirId,
      category,
      title,
      composer: composer || "",
      drive_file_url,
      audios,
      created_by: userId,
    };
    let { data, error } = await supabase
      .from("repertoire_pieces")
      .insert([payload])
      .select("*")
      .single();
    if (error && /audios/i.test(error.message || "")) {
      const { audios: _audios, ...withoutAudios } = payload;
      ({ data, error } = await supabase
        .from("repertoire_pieces")
        .insert([withoutAudios])
        .select("*")
        .single());
    }
    if (!error && data) return { piece: data, source: "supabase" };
    if (error) return { piece: null, error, source: "supabase" };
  }

  const all = readLocal(PIECES_KEY);
  all.push(row);
  writeLocal(PIECES_KEY, all);
  return { piece: row, source: "local" };
}

export async function deletePiece(pieceId, choirId) {
  if (choirId) {
    const { error } = await supabase
      .from("repertoire_pieces")
      .delete()
      .eq("id", pieceId);
    if (!error) return { source: "supabase" };
  }
  writeLocal(
    PIECES_KEY,
    readLocal(PIECES_KEY).filter((p) => p.id !== pieceId)
  );
  writeLocal(
    NOTES_KEY,
    readLocal(NOTES_KEY).filter((n) => n.piece_id !== pieceId)
  );
  return { source: "local" };
}

export async function listNotes(pieceId) {
  if (pieceId && !String(pieceId).startsWith("local-")) {
    const { data, error } = await supabase
      .from("piece_notes")
      .select("*")
      .eq("piece_id", pieceId)
      .order("created_at", { ascending: true });
    if (!error && data) return { notes: data, source: "supabase" };
  }

  const notes = readLocal(NOTES_KEY)
    .filter((n) => n.piece_id === pieceId)
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  return { notes, source: "local" };
}

export async function addNote({ pieceId, userId, content }) {
  const row = {
    id: crypto.randomUUID(),
    piece_id: pieceId,
    content,
    created_at: new Date().toISOString(),
    created_by: userId,
  };

  const { data, error } = await supabase
    .from("piece_notes")
    .insert([
      {
        piece_id: pieceId,
        content,
        created_by: userId,
      },
    ])
    .select("*")
    .single();
  if (!error && data) return { note: data, source: "supabase" };

  const all = readLocal(NOTES_KEY);
  all.push(row);
  writeLocal(NOTES_KEY, all);
  return { note: row, source: "local" };
}

export async function deleteNote(noteId) {
  const { error } = await supabase.from("piece_notes").delete().eq("id", noteId);
  if (!error) return { source: "supabase" };

  writeLocal(
    NOTES_KEY,
    readLocal(NOTES_KEY).filter((n) => n.id !== noteId)
  );
  return { source: "local" };
}
