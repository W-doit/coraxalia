import {
  Download,
  ExternalLink,
  FolderOpen,
  Hand,
  Pencil,
  PlusCircle,
  Trash2,
  Undo2,
  X,
  MessageSquare,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  extractDriveFileId,
  findScore,
  getCategoryFolderUrl,
  getPiecePreviewUrl,
} from "../../../../data/scores";
import { readLocalScore, saveLocalScore } from "../../../../utils/localScores";
import LocalScoreView from "./LocalScoreView";
import { KEEP_SCORE_TITLE } from "../ScoreTitle";
import {
  DATA_REFRESH_EVENT,
  SCORES_REFRESH_EVENT,
} from "../../../../utils/offlineData";
import { loadChoirScope } from "../../../../utils/choirScope";
import { fetchChoirProgramme, programmeList } from "../../../../utils/choirProgramme";
import {
  emptyAudioDraft,
  resolveMedia,
  VOICE_TRACKS,
} from "../../../../utils/programmeMedia";
import {
  addNote,
  addPiece,
  deleteNote,
  deletePiece,
  getChoirIdForCurrentUser,
  listNotes,
  listPieces,
  seedCatalogPieces,
} from "../../../../utils/repertoireStore";
import { rememberOwnAlert } from "../../../../utils/choirAlerts";
import { supabase } from "../../../../supabase/client";

const CATEGORIES = ["Navidad", "Sacro", "No Sacro"];
const VIEWER_KEY = "coraxalia_score_viewer";

function readViewerChoice() {
  try {
    const saved = JSON.parse(localStorage.getItem(VIEWER_KEY) || "");
    if (!saved || typeof saved !== "object") return {};
    return saved;
  } catch {
    return {};
  }
}

function titleKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function programmeOptionLabel(item) {
  const when = new Date(item.date).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
  });
  const kind = item.kind === "rehearsal" ? "Ensayo" : "Concierto";
  return `${kind} · ${item.title} (${when})`;
}

export default function Repertorio({ isAdmin = false }) {
  const savedViewer = useMemo(() => readViewerChoice(), []);
  const [activeTab, setActiveTab] = useState(
    CATEGORIES.includes(savedViewer.activeTab) ? savedViewer.activeTab : "Navidad"
  );
  const [viewMode, setViewMode] = useState(savedViewer.viewMode || "az");
  const [pieces, setPieces] = useState([]);
  const [selectedId, setSelectedId] = useState(savedViewer.selectedId || "");
  const [notes, setNotes] = useState([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [choirId, setChoirId] = useState(null);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [hasLocalScore, setHasLocalScore] = useState(false);
  const [useOnline, setUseOnline] = useState(false);
  const [annotating, setAnnotating] = useState(false);
  const [movingScore, setMovingScore] = useState(false);
  const localViewRef = useRef(null);
  const [savingScore, setSavingScore] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [newPiece, setNewPiece] = useState({
    category: "Navidad",
    title: "",
    composer: "",
    drive_file_url: "",
    scoreFile: null,
    note: "",
  });
  const [audioDraft, setAudioDraft] = useState(emptyAudioDraft);
  const [savingPiece, setSavingPiece] = useState(false);
  const [programmes, setProgrammes] = useState([]);
  const [isCoraxalia, setIsCoraxalia] = useState(false);

  useEffect(() => {
    localStorage.setItem(
      VIEWER_KEY,
      JSON.stringify({ viewMode, activeTab, selectedId })
    );
  }, [viewMode, activeTab, selectedId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ctx = await getChoirIdForCurrentUser();
      const scope = await loadChoirScope(supabase, ctx?.choirId);
      const merged = await fetchChoirProgramme(ctx?.choirId);
      if (!cancelled) {
        setIsCoraxalia(scope.isCoraxalia);
        setProgrammes(programmeList(merged));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (viewMode === "az") return;
    if (!programmes.some((item) => item.id === viewMode)) setViewMode("az");
  }, [programmes, viewMode]);
  const programme = programmes.find((item) => item.id === viewMode) || null;

  const orderedPieces = useMemo(() => {
    if (!programme) return pieces;
    return programme.repertoire
      .map((label, index) => {
        const score = findScore(label);
        const key = titleKey(score?.title || label);
        const found = pieces.find((piece) => titleKey(piece.title) === key);
        const womenOnly = (programme.womenOnly || []).some(
          (item) => titleKey(item) === titleKey(label)
        );
        const trial = (programme.tryPieces || []).some(
          (item) => titleKey(item) === titleKey(label)
        );
        const womenLabel = programme.womenOnlyLabel || "solo mujeres";
        const menuLabel = `${index + 1}. ${label}${trial ? " *" : ""}${
          womenOnly ? ` · ${womenLabel}` : ""
        }`;
        if (found) {
          return {
            ...found,
            menuLabel,
            drive_file_url: found.drive_file_url || score?.scoreUrl || "",
          };
        }
        if (!score?.scoreUrl) {
          return {
            id: `pending-${key.replace(/\s+/g, "-")}`,
            title: label,
            menuLabel,
            composer: "",
            category: "",
            drive_file_url: "",
          };
        }
        return {
          id: `catalog-${key.replace(/\s+/g, "-")}`,
          title: score.title,
          menuLabel,
          composer: score.composer || "",
          category: score.category,
          drive_file_url: score.scoreUrl,
        };
      })
      .filter(Boolean);
  }, [pieces, programme]);

  const selected = useMemo(
    () => orderedPieces.find((p) => p.id === selectedId) || null,
    [orderedPieces, selectedId]
  );

  const drivePreviewUrl = selected
    ? getPiecePreviewUrl(selected.drive_file_url)
    : null;
  const scoreFileId = selected
    ? extractDriveFileId(selected.drive_file_url)
    : null;
  const showLocal = hasLocalScore && !useOnline;
  const previewUrl = showLocal ? null : drivePreviewUrl;

  const folderUrl = getCategoryFolderUrl(activeTab);

  const loadPieces = useCallback(async (category, preferredId) => {
    setLoading(true);
    const ctx = await getChoirIdForCurrentUser();
    const nextChoirId = ctx?.choirId || null;
    const nextUserId = ctx?.userId || null;
    setChoirId(nextChoirId);
    setUserId(nextUserId);

    await seedCatalogPieces({
      choirId: nextChoirId,
      userId: nextUserId,
      isAdmin: ctx?.isAdmin,
    });

    const { pieces: rows } = await listPieces(nextChoirId, category);
    setPieces(rows);

    const kept =
      preferredId && rows.some((piece) => piece.id === preferredId);
    if (kept) setSelectedId(preferredId);
    else if (category || !preferredId) setSelectedId(rows[0]?.id || "");
    setLoading(false);
  }, []);

  const loadNotes = useCallback(async (pieceId) => {
    if (!pieceId) {
      setNotes([]);
      return;
    }
    const { notes: rows } = await listNotes(pieceId);
    setNotes(rows);
  }, []);

  useEffect(() => {
    const preferredId = selectedId || readViewerChoice().selectedId || "";
    if (viewMode === "az") loadPieces(activeTab, preferredId);
    else loadPieces(null, preferredId);
    // Restore the open score when the list changes, without reloading on every pick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, viewMode, loadPieces]);

  useEffect(() => {
    const onRefresh = () => {
      const preferredId = selectedId || readViewerChoice().selectedId || "";
      if (viewMode === "az") loadPieces(activeTab, preferredId);
      else loadPieces(null, preferredId);
    };
    window.addEventListener(DATA_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(DATA_REFRESH_EVENT, onRefresh);
  }, [activeTab, viewMode, loadPieces, selectedId]);

  useEffect(() => {
    if (!programme || loading) return;
    if (!orderedPieces.some((piece) => piece.id === selectedId)) {
      setSelectedId(orderedPieces[0]?.id || "");
    }
  }, [programme, orderedPieces, selectedId, loading]);

  useEffect(() => {
    loadNotes(selectedId);
  }, [selectedId, loadNotes]);

  useEffect(() => {
    let cancelled = false;
    setHasLocalScore(false);
    setUseOnline(false);
    setAnnotating(false);
    setMovingScore(false);
    setSaveError("");

    if (!scoreFileId) return undefined;

    const showLocal = () => {
      readLocalScore(scoreFileId).then((data) => {
        if (!cancelled) setHasLocalScore(Boolean(data));
      });
    };

    showLocal();
    window.addEventListener(SCORES_REFRESH_EVENT, showLocal);

    return () => {
      cancelled = true;
      window.removeEventListener(SCORES_REFRESH_EVENT, showLocal);
    };
  }, [scoreFileId]);

  const handleSaveScore = async () => {
    if (!scoreFileId || savingScore) return;
    setSavingScore(true);
    setSaveError("");
    try {
      await saveLocalScore(scoreFileId);
      setHasLocalScore(true);
      setUseOnline(false);
    } catch (error) {
      setSaveError(error?.message || "No se pudo guardar la partitura.");
    } finally {
      setSavingScore(false);
    }
  };

  const handleAddPiece = async () => {
    if (!newPiece.title.trim()) {
      alert("Escribe el título.");
      return;
    }
    if (!newPiece.scoreFile && !newPiece.drive_file_url.trim()) {
      alert("Sube la partitura o pega un enlace.");
      return;
    }
    if (!choirId) {
      alert("No se ha encontrado el coro.");
      return;
    }
    setSavingPiece(true);
    try {
      const scoreUrl = await resolveMedia({
        link: newPiece.drive_file_url,
        file: newPiece.scoreFile,
        bucket: "scores",
        choirId,
      });
      const audios = {};
      for (const voice of VOICE_TRACKS) {
        const draft = audioDraft[voice.key] || {};
        const url = await resolveMedia({
          link: draft.link,
          file: draft.file,
          bucket: "audios",
          choirId,
        });
        if (url) audios[voice.key] = url;
      }
      const { piece, error } = await addPiece({
        choirId,
        userId,
        category: newPiece.category,
        title: newPiece.title.trim(),
        composer: newPiece.composer.trim(),
        drive_file_url: scoreUrl,
        audios,
      });
      if (error || !piece?.id) {
        alert(error?.message || "No se pudo guardar la canción.");
        return;
      }
      if (newPiece.note.trim()) {
        await addNote({
          pieceId: piece.id,
          userId,
          content: newPiece.note.trim(),
        });
      }
      rememberOwnAlert("pieces", piece.id);
      rememberOwnAlert("pieces", newPiece.title.trim());
      setShowModal(false);
      setNewPiece({
        category: activeTab,
        title: "",
        composer: "",
        drive_file_url: "",
        scoreFile: null,
        note: "",
      });
      setAudioDraft(emptyAudioDraft());
      if (piece.category === activeTab) {
        await loadPieces(activeTab, piece.id);
      } else {
        setActiveTab(piece.category);
      }
    } catch (error) {
      alert(error?.message || "No se pudo subir el archivo.");
    } finally {
      setSavingPiece(false);
    }
  };

  const handleDeletePiece = async () => {
    if (!selected || !isAdmin) return;
    if (!window.confirm(`¿Eliminar “${selected.title}” del repertorio?`)) return;
    await deletePiece(selected.id, choirId);
    await loadPieces(activeTab);
  };

  const handleAddNote = async () => {
    if (!isAdmin || !selected || !noteDraft.trim()) return;
    await addNote({
      pieceId: selected.id,
      userId,
      content: noteDraft.trim(),
    });
    setNoteDraft("");
    await loadNotes(selected.id);
  };

  const handleDeleteNote = async (noteId) => {
    if (!isAdmin) return;
    await deleteNote(noteId);
    await loadNotes(selectedId);
  };

  return (
    <div className="flex-1 space-y-4 pt-4 pb-3 sm:pb-4 md:pb-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pr-3 sm:pr-4 md:pr-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Repertorio
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Visualiza la partitura y las notas del director.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setNewPiece({
                category: activeTab,
                title: "",
                composer: "",
                drive_file_url: "",
                scoreFile: null,
                note: "",
              });
              setAudioDraft(emptyAudioDraft());
              setShowModal(true);
            }}
            className="btn-brand flex items-center text-sm"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Añadir pieza
          </button>
        )}
      </div>

      <div className="pr-3 sm:pr-4 md:pr-6">
        <label className="text-sm font-medium text-gray-700" htmlFor="score-view">
          Ver partituras
        </label>
        <select
          id="score-view"
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value)}
          className="mt-1 w-full border rounded-lg px-3 py-2 bg-white text-sm"
        >
          <option value="az">A–Z</option>
          {programmes.map((item) => (
            <option key={item.id} value={item.id}>
              {programmeOptionLabel(item)}
            </option>
          ))}
        </select>
        {programme?.repertoireNote && (
          <p className="mt-2 text-xs text-gray-600">{programme.repertoireNote}</p>
        )}
      </div>

      {/* Category tabs */}
      {viewMode === "az" && (
      <div className="flex flex-wrap gap-2 pr-3 sm:pr-4 md:pr-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveTab(cat)}
            className={`px-4 py-2 text-sm rounded ${
              activeTab === cat ? "btn-brand" : "btn-accent-soft"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      )}

      {viewMode === "az" && isCoraxalia && (
      <a
        href={folderUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 pr-3 sm:pr-4 md:pr-6 text-sm text-accent-ink hover:underline"
      >
        <FolderOpen className="h-4 w-4" />
        Abrir carpeta Drive · {activeTab} (audios y materiales)
        <ExternalLink className="h-3.5 w-3.5 opacity-70" />
      </a>
      )}

      {/* Song select */}
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center pr-3 sm:pr-4 md:pr-6">
        <label className="text-sm font-medium text-gray-700 shrink-0">
          Partitura
        </label>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          disabled={loading || orderedPieces.length === 0}
          className={`w-full border rounded-lg px-3 py-2 bg-white text-sm ${KEEP_SCORE_TITLE.className}`}
          translate={KEEP_SCORE_TITLE.translate}
        >
          {orderedPieces.length === 0 ? (
            <option value="">
              {loading ? "Cargando…" : "No hay piezas en esta lista"}
            </option>
          ) : (
            orderedPieces.map((p) => (
              <option key={p.id} value={p.id} translate="no">
                {p.menuLabel || p.title}
                {!p.menuLabel && p.composer ? ` — ${p.composer}` : ""}
              </option>
            ))
          )}
        </select>
        {scoreFileId && (
          <button
            type="button"
            onClick={handleSaveScore}
            disabled={savingScore || hasLocalScore}
            className="inline-flex items-center gap-1 text-sm whitespace-nowrap px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-70"
          >
            <Download className="h-4 w-4" />
            {savingScore
              ? "Guardando…"
              : hasLocalScore
                ? "En el dispositivo"
                : "Guardar en el dispositivo"}
          </button>
        )}
        {hasLocalScore && (
          <button
            type="button"
            onClick={() => {
              setAnnotating(false);
              setMovingScore(false);
              setUseOnline((current) => {
                if (current) return false;
                if (typeof navigator !== "undefined" && navigator.onLine === false) {
                  setSaveError("Sin conexión: la partitura en línea no está disponible.");
                  return false;
                }
                setSaveError("");
                return true;
              });
            }}
            className="inline-flex items-center gap-1 text-sm whitespace-nowrap px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
          >
            {showLocal ? "Ver en línea" : "Ver copia guardada"}
          </button>
        )}
        {showLocal && (
          <button
            type="button"
            onClick={() => {
              setAnnotating((current) => !current);
              setMovingScore(false);
            }}
            className="inline-flex items-center gap-1 text-sm whitespace-nowrap px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
          >
            <Pencil className="h-4 w-4" />
            {annotating ? "Listo" : "Anotar"}
          </button>
        )}
        {showLocal && annotating && (
          <>
            <button
              type="button"
              onClick={() => setMovingScore(false)}
              className={`inline-flex items-center gap-1 text-sm whitespace-nowrap px-3 py-2 rounded-lg border ${
                movingScore
                  ? "border-gray-300 bg-white hover:bg-gray-50"
                  : "border-gray-900 bg-gray-900 text-white"
              }`}
            >
              <Pencil className="h-4 w-4" />
              Lápiz
            </button>
            <button
              type="button"
              onClick={() => setMovingScore(true)}
              className={`inline-flex items-center gap-1 text-sm whitespace-nowrap px-3 py-2 rounded-lg border ${
                movingScore
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "border-gray-300 bg-white hover:bg-gray-50"
              }`}
            >
              <Hand className="h-4 w-4" />
              Mover
            </button>
            <button
              type="button"
              onClick={() => localViewRef.current?.undo()}
              className="inline-flex items-center gap-1 text-sm whitespace-nowrap px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
            >
              <Undo2 className="h-4 w-4" />
              Deshacer
            </button>
            <button
              type="button"
              onClick={() => localViewRef.current?.clear()}
              className="inline-flex items-center gap-1 text-sm whitespace-nowrap px-3 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
            >
              Borrar anotaciones
            </button>
          </>
        )}
        {isAdmin && selected && (
          <button
            type="button"
            onClick={handleDeletePiece}
            className="inline-flex items-center gap-1 text-sm text-rose-700 px-3 py-2 rounded-lg border border-rose-200 hover:bg-rose-50"
          >
            <Trash2 className="h-4 w-4" />
            Quitar
          </button>
        )}
      </div>

      {saveError && (
        <p className="px-3 text-sm text-rose-700">{saveError}</p>
      )}

      <div className="mx-3 sm:mx-4 md:mx-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-gray-600" />
          <h3 className="font-semibold text-gray-900">Notas del director</h3>
        </div>

        {!selected ? (
          <p className="text-sm text-gray-500">
            Selecciona una partitura para ver las notas.
          </p>
        ) : notes.length === 0 ? (
          <p className="text-sm text-gray-500 mb-3">Aún no hay notas.</p>
        ) : (
          <ul className="space-y-2 mb-4">
            {notes.map((n) => (
              <li
                key={n.id}
                className="flex items-start justify-between gap-3 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2"
              >
                <div>
                  <p className="text-sm text-gray-800 whitespace-pre-wrap">
                    {n.content}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-1">
                    {new Date(n.created_at).toLocaleString("es-ES")}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(n.id)}
                    className="text-gray-400 hover:text-rose-600 shrink-0"
                    aria-label="Eliminar nota"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {isAdmin && selected && (
          <div className="flex flex-col sm:flex-row gap-2">
            <textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              rows={2}
              placeholder="Ej. Cortar desde el compás 32 · pianissimo en el final…"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleAddNote}
              className="btn-brand px-4 py-2 text-sm shrink-0 self-stretch sm:self-end"
            >
              Añadir
            </button>
          </div>
        )}
      </div>

      {selected && VOICE_TRACKS.some((voice) => selected.audios?.[voice.key]) && (
        <div className="mx-3 sm:mx-4 md:mx-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
          <h3 className="font-semibold text-gray-900">Audios</h3>
          {VOICE_TRACKS.filter((voice) => selected.audios?.[voice.key]).map((voice) => (
            <div key={voice.key}>
              <p className="text-sm text-gray-700 mb-1">{voice.label}</p>
              <audio controls src={selected.audios[voice.key]} className="w-full" />
            </div>
          ))}
        </div>
      )}

      {/* PDF embed: saved copy on this device, otherwise the Drive preview */}
      <div className="border-y border-gray-200 bg-white overflow-hidden">
        {showLocal && (
          <p className="px-3 py-1 text-xs text-gray-500 bg-gray-50 border-b border-gray-200">
            {annotating
              ? movingScore
                ? "Mover: desliza con el dedo para bajar la partitura. Pulsa Lápiz para seguir anotando."
                : "Lápiz para anotar. Mover para bajar con el dedo. Con dos dedos también puedes bajar."
              : "Copia guardada en este dispositivo. El enlace de Drive se mantiene."}
          </p>
        )}
        {useOnline && hasLocalScore && (
          <p className="px-3 py-1 text-xs text-gray-500 bg-gray-50 border-b border-gray-200">
            Partitura en línea. La copia del dispositivo sigue guardada.
          </p>
        )}
        {showLocal && scoreFileId ? (
          <LocalScoreView
            ref={localViewRef}
            fileId={scoreFileId}
            editing={annotating}
            moving={movingScore}
          />
        ) : previewUrl ? (
          <iframe
            title={selected?.title || "Partitura"}
            src={previewUrl}
            className="w-full h-[min(140vh,1800px)] bg-gray-100"
            allow="autoplay"
          />
        ) : (
          <div className="flex h-[min(60vh,640px)] flex-col items-center justify-center gap-2 px-4 text-center text-gray-500">
            <p className="font-medium text-gray-700">
              {pieces.length === 0
                ? "Añade una pieza con enlace al PDF de Drive"
                : selected && !selected.drive_file_url
                  ? "Esta pieza todavía no tiene partitura en Drive"
                  : "No se pudo generar la vista previa"}
            </p>
            <p className="text-sm max-w-md">
              {selected && !selected.drive_file_url
                ? "Cuando esté en la carpeta del coro, el enlace aparecerá aquí."
                : "Usa un enlace de archivo de Google Drive (compartido con el coro). El visor muestra la copia guardada en el dispositivo, o la de Drive si aún no se ha guardado."}
            </p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-lg relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-semibold mb-2">Añadir canción</h3>
            <p className="text-xs text-gray-500 mb-4">
              La partitura y cada audio pueden subirse aquí o pegarse como enlace.
              Las notas del director quedan en la canción.
            </p>
            <div className="space-y-3">
              <select
                value={newPiece.category}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, category: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Título *"
                value={newPiece.title}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, title: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              />
              <input
                type="text"
                placeholder="Compositor (opcional)"
                value={newPiece.composer}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, composer: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              />
              <div className="space-y-1">
                <p className="text-sm font-medium text-gray-700">Partitura</p>
                <input
                  type="url"
                  placeholder="Enlace al PDF"
                  value={newPiece.drive_file_url}
                  onChange={(e) =>
                    setNewPiece({ ...newPiece, drive_file_url: e.target.value })
                  }
                  className="w-full border rounded px-3 py-2"
                />
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) =>
                    setNewPiece({
                      ...newPiece,
                      scoreFile: e.target.files?.[0] || null,
                    })
                  }
                  className="w-full text-sm"
                />
              </div>
              {VOICE_TRACKS.map((voice) => (
                <div key={voice.key} className="space-y-1">
                  <p className="text-sm font-medium text-gray-700">{voice.label}</p>
                  <input
                    type="url"
                    placeholder="Enlace del audio"
                    value={audioDraft[voice.key]?.link || ""}
                    onChange={(e) =>
                      setAudioDraft((current) => ({
                        ...current,
                        [voice.key]: {
                          ...current[voice.key],
                          link: e.target.value,
                        },
                      }))
                    }
                    className="w-full border rounded px-3 py-2"
                  />
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) =>
                      setAudioDraft((current) => ({
                        ...current,
                        [voice.key]: {
                          ...current[voice.key],
                          file: e.target.files?.[0] || null,
                        },
                      }))
                    }
                    className="w-full text-sm"
                  />
                </div>
              ))}
              <textarea
                rows={2}
                placeholder="Nota del director (opcional)"
                value={newPiece.note}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, note: e.target.value })
                }
                className="w-full border rounded px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleAddPiece}
                disabled={savingPiece}
                className="w-full btn-brand py-2 rounded"
              >
                {savingPiece ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
