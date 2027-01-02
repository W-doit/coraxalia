import { ChevronDown, ChevronUp, X } from "lucide-react";
import ScoreTitle, { KEEP_SCORE_TITLE } from "../ScoreTitle";

export default function SongPicker({ songs, value, onChange }) {
  const addSong = (title) => {
    if (!title) return;
    if (value.some((item) => item === title)) return;
    onChange([...value, title]);
  };

  const available = songs.filter(
    (song) => !value.some((title) => title === song.title)
  );

  const move = (index, direction) => {
    const next = [...value];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const remove = (index) => {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Repertorio
      </label>
      <select
        value=""
        onChange={(event) => addSong(event.target.value)}
        className={`w-full border rounded px-3 py-2 bg-white ${KEEP_SCORE_TITLE.className}`}
        translate={KEEP_SCORE_TITLE.translate}
      >
        <option value="">Añadir una canción…</option>
        {available.map((song) => (
          <option key={song.id} value={song.title} translate="no">
            {song.title}
          </option>
        ))}
      </select>
      {value.length === 0 ? (
        <p className="text-xs text-gray-500">Aún no hay canciones en el orden.</p>
      ) : (
        <ol className="space-y-1">
          {value.map((title, index) => (
            <li
              key={`${title}-${index}`}
              className="flex items-center gap-2 rounded border border-gray-200 bg-gray-50 px-2 py-1.5"
            >
              <span className="w-5 text-xs text-gray-500">{index + 1}</span>
              <ScoreTitle className="flex-1 text-sm text-gray-800">{title}</ScoreTitle>
              <button
                type="button"
                onClick={() => move(index, -1)}
                className="text-gray-500 hover:text-gray-800"
                aria-label="Subir"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                className="text-gray-500 hover:text-gray-800"
                aria-label="Bajar"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => remove(index)}
                className="text-gray-400 hover:text-rose-600"
                aria-label="Quitar"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
