import { useEffect, useState } from "react";
import { supabase } from "../../../../supabase/client";
import { getDrivePreviewUrl } from "../../../../data/scores";
import {
  STUDY_VOICES,
  driveAudioUrl,
  practiceAudio,
  studyLibrary,
  voiceFromProfile,
  youtubeWatchUrl,
} from "../../../../data/studyTracks";
import { readLocalScore } from "../../../../utils/localScores";
import { SCORES_REFRESH_EVENT } from "../../../../utils/offlineData";
import LocalScoreView from "../Repertoire/LocalScoreView";
import { KEEP_SCORE_TITLE } from "../ScoreTitle";
import { extractDriveFileId } from "../../../../data/scores";
import { listPieces } from "../../../../utils/repertoireStore";
import { loadChoirScope } from "../../../../utils/choirScope";
import { getChoirIdForCurrentUser } from "../../../../utils/repertoireStore";

export default function Estudio() {
  const [library, setLibrary] = useState(studyLibrary);
  const [pieceTitle, setPieceTitle] = useState(studyLibrary[0]?.title || "");
  const [voice, setVoice] = useState("soprano");
  const [hasLocalScore, setHasLocalScore] = useState(false);
  const [online, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine
  );

  const piece =
    library.find((item) => item.title === pieceTitle) || library[0];
  const practice = practiceAudio(piece, voice);
  const audioId = practice?.kind === "drive" ? practice.id : "";
  const youtubeId = practice?.kind === "youtube" ? practice.id : "";
  const previewUrl = piece
    ? getDrivePreviewUrl(`https://drive.google.com/file/d/${piece.fileId}/view`)
    : null;
  const voiceLabel = STUDY_VOICES.find((item) => item.id === voice)?.label || voice;
  const sharedWith = audioId
    ? STUDY_VOICES.filter(
        (item) => item.id !== voice && piece?.tracks?.[item.id] === audioId
      ).map((item) => item.label)
    : [];

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(async ({ data }) => {
      const userId = data.session?.user?.id;
      if (!userId) return;
      const { data: row } = await supabase
        .from("users")
        .select("cuerda")
        .eq("id", userId)
        .single();
      if (!cancelled && row?.cuerda) setVoice(voiceFromProfile(row.cuerda));

      const ctx = await getChoirIdForCurrentUser();
      const scope = await loadChoirScope(supabase, ctx?.choirId);
      if (cancelled) return;
      if (scope.isCoraxalia) {
        setLibrary(studyLibrary);
        setPieceTitle((current) => current || studyLibrary[0]?.title || "");
        return;
      }

      const { pieces } = await listPieces(ctx?.choirId);
      if (cancelled) return;
      const ownLibrary = (pieces || []).map((item) => ({
        title: item.title,
        fileId: extractDriveFileId(item.drive_file_url) || item.id,
        tracks: item.audios || {},
      }));
      setLibrary(ownLibrary);
      setPieceTitle(ownLibrary[0]?.title || "");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setHasLocalScore(false);
    if (!piece?.fileId) return undefined;

    const showLocal = () => {
      readLocalScore(piece.fileId).then((data) => {
        if (!cancelled) setHasLocalScore(Boolean(data));
      });
    };

    showLocal();
    window.addEventListener(SCORES_REFRESH_EVENT, showLocal);
    return () => {
      cancelled = true;
      window.removeEventListener(SCORES_REFRESH_EVENT, showLocal);
    };
  }, [piece?.fileId]);

  return (
    <div className="flex-1 space-y-4 pt-4 pb-3 sm:pb-4 md:pb-6">
      <div className="pr-3 sm:pr-4 md:pr-6">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Estudio</h2>
        <p className="text-sm text-gray-500 mt-1">
          Practica en casa. Elige la pieza y tu cuerda para oír el audio.
        </p>
      </div>

      <div className="grid gap-3 pr-3 sm:pr-4 md:pr-6 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div>
          <label className="text-sm font-medium text-gray-700" htmlFor="study-piece">
            Partitura
          </label>
          <select
            id="study-piece"
            value={piece?.title || ""}
            onChange={(event) => setPieceTitle(event.target.value)}
            className={`mt-1 w-full border rounded-lg px-3 py-2 bg-white text-sm ${KEEP_SCORE_TITLE.className}`}
            translate={KEEP_SCORE_TITLE.translate}
          >
            {library.map((item) => (
              <option key={item.fileId} value={item.title} translate="no">
                {item.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700" htmlFor="study-voice">
            Cuerda
          </label>
          <select
            id="study-voice"
            value={voice}
            onChange={(event) => setVoice(event.target.value)}
            className="mt-1 w-full border rounded-lg px-3 py-2 bg-white text-sm"
          >
            {STUDY_VOICES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="pr-3 sm:pr-4 md:pr-6">
        {online && audioId ? (
          <div className="space-y-1">
            <audio
              key={audioId}
              controls
              preload="none"
              src={driveAudioUrl(audioId)}
              className="w-full"
            >
              Tu navegador no puede reproducir este audio.
            </audio>
            {sharedWith.length > 0 && (
              <p className="text-xs text-gray-500">
                Esta grabación va junta con {sharedWith.join(" y ")}.
              </p>
            )}
          </div>
        ) : online && youtubeId ? (
          <div className="space-y-2">
            {practice?.fullMix && (
              <p className="text-sm text-gray-600">
                En la carpeta de Drive solo está la partitura. Esta es la grabación de todos.
              </p>
            )}
            <iframe
              key={youtubeId}
              title={`${piece?.title || "Audio"} · ${voiceLabel}`}
              src={`https://www.youtube.com/embed/${youtubeId}`}
              className="aspect-video w-full rounded-lg bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <a
              href={youtubeWatchUrl(youtubeId)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex text-sm text-gray-700 underline underline-offset-2"
            >
              Abrir en YouTube
            </a>
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            {online
              ? `No hay audio de ${voiceLabel} para esta pieza.`
              : "Sin conexión: el audio no está disponible. La partitura guardada sí se puede ver."}
          </p>
        )}
      </div>

      <div className="border-y border-gray-200 bg-white overflow-hidden">
        {hasLocalScore && (
          <p className="px-3 py-1 text-xs text-gray-500 bg-gray-50 border-b border-gray-200">
            Copia guardada en este dispositivo.
          </p>
        )}
        {hasLocalScore && piece?.fileId ? (
          <LocalScoreView fileId={piece.fileId} editing={false} />
        ) : previewUrl && online ? (
          <iframe
            title={piece?.title || "Partitura"}
            src={previewUrl}
            className="w-full h-[min(80vh,1200px)] bg-gray-100"
          />
        ) : (
          <div className="flex h-64 items-center justify-center px-4 text-center text-gray-500">
            {online
              ? "No se pudo mostrar la partitura."
              : "Sin conexión y esta partitura no está guardada en el dispositivo."}
          </div>
        )}
      </div>
    </div>
  );
}
