import {
  ExternalLink,
  FolderOpen,
  PlusCircle,
  Trash2,
  X,
  MessageSquare,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getCategoryFolderUrl,
  getDrivePreviewUrl,
} from "../../../../data/scores";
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

const CATEGORIES = ["Navidad", "Sacro", "No Sacro"];

export default function Repertorio({ isAdmin = false }) {
  const [activeTab, setActiveTab] = useState("Navidad");
  const [pieces, setPieces] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [notes, setNotes] = useState([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [choirId, setChoirId] = useState(null);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newPiece, setNewPiece] = useState({
    category: "Navidad",
    title: "",
    composer: "",
    drive_file_url: "",
  });

  const selected = useMemo(
    () => pieces.find((p) => p.id === selectedId) || null,
    [pieces, selectedId]
  );

  const previewUrl = selected
    ? getDrivePreviewUrl(selected.drive_file_url)
    : null;

  const folderUrl = getCategoryFolderUrl(activeTab);

  const loadPieces = useCallback(async (category, preferredId) => {
    setLoading(true);
    const ctx = await getChoirIdForCurrentUser();
    const nextChoirId = ctx?.choirId || null;
    const nextUserId = ctx?.userId || null;
    setChoirId(nextChoirId);
    setUserId(nextUserId);

    await seedCatalogPieces({ choirId: nextChoirId, userId: nextUserId });

    const { pieces: rows } = await listPieces(nextChoirId, category);
    setPieces(rows);

    const nextId =
      (preferredId && rows.some((p) => p.id === preferredId) && preferredId) ||
      rows[0]?.id ||
      "";
    setSelectedId(nextId);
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
    loadPieces(activeTab);
  }, [activeTab, loadPieces]);

  useEffect(() => {
    loadNotes(selectedId);
  }, [selectedId, loadNotes]);

  const handleAddPiece = async () => {
    if (!newPiece.title.trim() || !newPiece.drive_file_url.trim()) {
      alert("Completa título y enlace de Drive al PDF.");
      return;
    }
    if (!getDrivePreviewUrl(newPiece.drive_file_url)) {
      alert(
        "El enlace debe ser un archivo de Google Drive (…/file/d/ID/…). "
      );
      return;
    }

    const { piece } = await addPiece({
      choirId,
      userId,
      category: newPiece.category,
      title: newPiece.title.trim(),
      composer: newPiece.composer.trim(),
      drive_file_url: newPiece.drive_file_url.trim(),
    });

    setShowModal(false);
    setNewPiece({
      category: activeTab,
      title: "",
      composer: "",
      drive_file_url: "",
    });

    if (piece.category === activeTab) {
      await loadPieces(activeTab, piece.id);
    } else {
      setActiveTab(piece.category);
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
    <div className="flex-1 space-y-4 p-3 sm:p-4 md:p-6 pt-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Repertorio
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Visualiza la partitura y las anotaciones del coro. Los audios están
            en la carpeta de Drive.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setNewPiece((p) => ({ ...p, category: activeTab }));
              setShowModal(true);
            }}
            className="btn-brand flex items-center text-sm"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Añadir pieza
          </button>
        )}
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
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

      <a
        href={folderUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-sm text-accent-ink hover:underline"
      >
        <FolderOpen className="h-4 w-4" />
        Abrir carpeta Drive · {activeTab} (audios y materiales)
        <ExternalLink className="h-3.5 w-3.5 opacity-70" />
      </a>

      {/* Song select */}
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
        <label className="text-sm font-medium text-gray-700 shrink-0">
          Partitura
        </label>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          disabled={loading || pieces.length === 0}
          className="w-full border rounded-lg px-3 py-2 bg-white text-sm"
        >
          {pieces.length === 0 ? (
            <option value="">
              {loading ? "Cargando…" : "No hay piezas en esta categoría"}
            </option>
          ) : (
            pieces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
                {p.composer ? ` — ${p.composer}` : ""}
              </option>
            ))
          )}
        </select>
        {selected?.drive_file_url && (
          <a
            href={selected.drive_file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm whitespace-nowrap btn-accent-soft px-3 py-2 rounded-lg"
          >
            <ExternalLink className="h-4 w-4" />
            Abrir en Drive
          </a>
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

      {/* PDF embed */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
        {previewUrl ? (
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
                : "No se pudo generar la vista previa"}
            </p>
            <p className="text-sm max-w-md">
              Usa un enlace de archivo de Google Drive (compartido con el coro).
              Si el embed falla, usa “Abrir en Drive”.
            </p>
          </div>
        )}
      </div>

      {/* Annotations under embed */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-gray-600" />
          <h3 className="font-semibold text-gray-900">Anotaciones del coro</h3>
          <span className="text-xs text-gray-500">
            Visibles para todos · solo admin escribe
          </span>
        </div>

        {!selected ? (
          <p className="text-sm text-gray-500">
            Selecciona una partitura para ver anotaciones.
          </p>
        ) : notes.length === 0 ? (
          <p className="text-sm text-gray-500 mb-3">
            Aún no hay anotaciones
            {isAdmin ? ". Añade cortes, dinámica, entradas…" : "."}
          </p>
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
                    aria-label="Eliminar anotación"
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

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md relative">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-semibold mb-2">Añadir pieza</h3>
            <p className="text-xs text-gray-500 mb-4">
              Nombre + enlace al PDF en Google Drive (archivo compartido con el
              coro).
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
              <input
                type="url"
                placeholder="Enlace Drive al PDF *"
                value={newPiece.drive_file_url}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, drive_file_url: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              />
              <button
                type="button"
                onClick={handleAddPiece}
                className="w-full btn-brand py-2 rounded"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
