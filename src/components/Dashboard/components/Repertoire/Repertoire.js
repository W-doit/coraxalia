import { FileText, FolderOpen, ExternalLink, PlusCircle, X } from "lucide-react";
import { useState, useEffect } from "react";
import {
  SCORES_DRIVE_FOLDER,
  getCategoryFolderUrl,
  repertoireFolders,
  scoresCatalog,
} from "../../../../data/scores";

const STORAGE_KEY = "repertoireData_v3";

const initialRepertoire = [
  {
    category: "Navidad",
    pieces: scoresCatalog
      .filter((s) => s.category === "Navidad")
      .map((s) => ({
        title: s.title,
        composer: s.composer || "—",
        year: "",
        scoreUrl: s.scoreUrl || "",
        filesUrl: "",
      })),
  },
  {
    category: "Sacro",
    pieces: [],
  },
  {
    category: "No Sacro",
    pieces: [],
  },
];

export default function Repertorio({ isAdmin = false }) {
  const [repertoire, setRepertoire] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [newPiece, setNewPiece] = useState({
    category: "Navidad",
    title: "",
    composer: "",
    year: "",
    scoreUrl: "",
    filesUrl: "",
  });

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setRepertoire(JSON.parse(stored));
    } else {
      setRepertoire(initialRepertoire);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialRepertoire));
    }
  }, []);

  useEffect(() => {
    if (repertoire.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(repertoire));
    }
  }, [repertoire]);

  const categories = ["all", ...repertoire.map((r) => r.category.toLowerCase())];

  const filteredRepertoire =
    activeTab === "all"
      ? repertoire
      : repertoire.filter((r) => r.category.toLowerCase() === activeTab);

  const handleAddPiece = () => {
    if (!newPiece.category || !newPiece.title)
      return alert("Por favor completa los campos requeridos.");

    const updated = [...repertoire];
    const categoryIndex = updated.findIndex(
      (c) => c.category.toLowerCase() === newPiece.category.toLowerCase()
    );

    const piece = {
      title: newPiece.title,
      composer: newPiece.composer,
      year: newPiece.year,
      scoreUrl: newPiece.scoreUrl,
      filesUrl: newPiece.filesUrl,
    };

    if (categoryIndex !== -1) {
      updated[categoryIndex].pieces.push(piece);
    } else {
      updated.push({
        category: newPiece.category,
        pieces: [piece],
      });
    }

    setRepertoire(updated);
    setShowModal(false);
    setNewPiece({
      category: "Navidad",
      title: "",
      composer: "",
      year: "",
      scoreUrl: "",
      filesUrl: "",
    });
  };

  return (
    <div className="flex-1 space-y-4 p-3 sm:p-4 md:p-8 pt-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Repertorio
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Las partituras viven en Google Drive. Abrir / editar allí (si tienes
            permiso).
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 w-full sm:w-auto">
          {isAdmin && (
            <button
              onClick={() => setShowModal(true)}
              className="btn-brand flex items-center justify-center text-sm"
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Añadir pieza
            </button>
          )}
          <a
            href={SCORES_DRIVE_FOLDER}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-accent flex items-center justify-center text-sm"
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            Abrir Google Drive
          </a>
        </div>
      </div>

      {/* Drive category folders */}
      <div className="grid gap-3 sm:grid-cols-3">
        {repertoireFolders.map((folder) => {
          const url = folder.folderUrl || SCORES_DRIVE_FOLDER;
          return (
            <a
              key={folder.id}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-lg border bg-white p-4 hover:bg-gray-50 transition"
            >
              <FolderOpen className="h-6 w-6 text-amber-600 shrink-0" />
              <div>
                <p className="font-medium text-sm">{folder.label}</p>
                <p className="text-xs text-gray-500">Abrir carpeta en Drive</p>
              </div>
            </a>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveTab(cat)}
            className={`px-4 py-2 text-sm rounded ${
              activeTab === cat
                ? "btn-brand"
                : "btn-accent-soft"
            }`}
          >
            {cat === "all" ? "Todo" : cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {filteredRepertoire.map((category, index) => (
          <div
            key={index}
            className="border rounded-lg shadow-sm p-4 bg-white overflow-x-auto"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg sm:text-xl font-semibold">
                  {category.category}
                </h3>
                <p className="text-sm text-gray-500">
                  Piezas en la app · partituras en Drive
                </p>
              </div>
              <a
                href={getCategoryFolderUrl(category.category)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-sm text-accent-ink hover:underline"
              >
                <FolderOpen className="mr-1 h-4 w-4" />
                Carpeta Drive
              </a>
            </div>

            {category.pieces.length === 0 ? (
              <p className="text-sm text-gray-500">
                Aún no hay piezas listadas aquí. Usa “Añadir pieza” o abre la
                carpeta de Drive.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {category.pieces.map((piece, pieceIndex) => {
                  const scoreHref =
                    piece.scoreUrl || getCategoryFolderUrl(category.category);
                  return (
                    <div
                      key={pieceIndex}
                      className="flex flex-col sm:flex-row items-start sm:items-center p-4 rounded-lg border bg-gray-50 hover:bg-gray-100 transition"
                    >
                      <div className="mr-0 sm:mr-4 mb-3 sm:mb-0">
                        <FileText className="h-8 w-8 text-gray-400" />
                      </div>
                      <div className="w-full">
                        <h4 className="font-medium break-words">{piece.title}</h4>
                        <p className="text-sm text-gray-500">
                          {piece.composer}
                          {piece.year ? `, ${piece.year}` : ""}
                        </p>
                        <div className="flex flex-wrap mt-2 gap-2">
                          <a
                            href={scoreHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center px-3 py-1 border text-sm rounded hover:bg-gray-200"
                          >
                            <FileText className="mr-2 h-4 w-4" />
                            {piece.scoreUrl ? "Abrir partitura" : "Ver en Drive"}
                          </a>
                          {piece.filesUrl && (
                            <a
                              href={piece.filesUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center px-3 py-1 border text-sm rounded hover:bg-gray-200"
                            >
                              <FolderOpen className="mr-2 h-4 w-4" />
                              Archivos
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-semibold mb-4">Añadir nueva pieza</h3>
            <p className="text-xs text-gray-500 mb-3">
              Pega el enlace de Google Drive del archivo (compartido con el
              coro). La edición de la partitura se hace en Drive.
            </p>

            <div className="space-y-3">
              <select
                value={newPiece.category}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, category: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              >
                {["Navidad", "Sacro", "No Sacro"].map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <input
                type="text"
                placeholder="Título"
                value={newPiece.title}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, title: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              />
              <input
                type="text"
                placeholder="Compositor"
                value={newPiece.composer}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, composer: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              />
              <input
                type="text"
                placeholder="URL de partitura (Google Drive)"
                value={newPiece.scoreUrl}
                onChange={(e) =>
                  setNewPiece({ ...newPiece, scoreUrl: e.target.value })
                }
                className="w-full border rounded px-3 py-2"
              />
            </div>

            <button
              onClick={handleAddPiece}
              className="btn-brand mt-4 w-full"
            >
              Guardar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
