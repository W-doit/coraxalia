import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf";
import { readLocalScore } from "../../../../utils/localScores";
import { readScoreNotes, writeScoreNotes } from "../../../../utils/scoreNotes";

GlobalWorkerOptions.workerSrc = `${process.env.PUBLIC_URL || ""}/pdf.worker.min.js`;

const PEN = { color: "#b91c1c", size: 0.0035 };

function pointOn(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: rect.width ? (event.clientX - rect.left) / rect.width : 0,
    y: rect.height ? (event.clientY - rect.top) / rect.height : 0,
  };
}

function paintStrokes(canvas, strokes) {
  const context = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 1;
  const height = canvas.clientHeight || 1;
  const nextWidth = Math.floor(width * ratio);
  const nextHeight = Math.floor(height * ratio);
  if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
    canvas.width = nextWidth;
    canvas.height = nextHeight;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.lineCap = "round";
  context.lineJoin = "round";
  (strokes || []).forEach((stroke) => {
    if (!stroke.points?.length) return;
    context.strokeStyle = stroke.color || PEN.color;
    context.lineWidth = Math.max((stroke.size || PEN.size) * width, 1.25);
    context.beginPath();
    stroke.points.forEach((point, index) => {
      const x = point.x * width;
      const y = point.y * height;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.stroke();
  });
}

const LocalScoreView = forwardRef(function LocalScoreView({ fileId, editing }, ref) {
  const hostRef = useRef(null);
  const editingRef = useRef(editing);
  const notesRef = useRef({ pages: {}, history: [] });
  const fileIdRef = useRef(fileId);
  const [error, setError] = useState("");

  editingRef.current = editing;
  fileIdRef.current = fileId;

  useImperativeHandle(ref, () => ({
    undo() {
      const notes = notesRef.current;
      const page = notes.history.pop();
      if (!page) return;
      notes.pages[page]?.pop();
      const ink = hostRef.current?.querySelector(`[data-page="${page}"]`);
      if (ink) paintStrokes(ink, notes.pages[page]);
      writeScoreNotes(fileIdRef.current, notes);
    },
    clear() {
      notesRef.current = { pages: {}, history: [] };
      hostRef.current?.querySelectorAll("[data-ink]").forEach((ink) => {
        paintStrokes(ink, []);
      });
      writeScoreNotes(fileIdRef.current, notesRef.current);
    },
  }));

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    host.querySelectorAll("[data-ink]").forEach((ink) => {
      ink.style.pointerEvents = editing ? "auto" : "none";
      ink.style.cursor = editing ? "crosshair" : "default";
    });
  }, [editing]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !fileId) return undefined;
    let cancelled = false;
    setError("");
    host.replaceChildren();

    const draw = async () => {
      const [data, notes] = await Promise.all([
        readLocalScore(fileId),
        readScoreNotes(fileId),
      ]);
      if (cancelled) return;
      if (!data) {
        setError("No hay una copia guardada de esta partitura.");
        return;
      }
      notesRef.current = notes;
      const pdf = await getDocument({ data }).promise;
      if (cancelled) return;
      const width = host.clientWidth || host.parentElement?.clientWidth || 800;

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        if (cancelled) return;
        const page = await pdf.getPage(pageNumber);
        const unscaled = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          scale: Math.max(width, 320) / unscaled.width,
        });
        const wrap = document.createElement("div");
        wrap.style.position = "relative";
        wrap.style.marginBottom = "8px";

        const canvas = document.createElement("canvas");
        const ratio = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * ratio);
        canvas.height = Math.floor(viewport.height * ratio);
        canvas.style.width = "100%";
        canvas.style.height = "auto";
        canvas.style.display = "block";
        canvas.style.background = "#fff";
        wrap.appendChild(canvas);

        const ink = document.createElement("canvas");
        ink.dataset.ink = "1";
        ink.dataset.page = String(pageNumber);
        ink.style.position = "absolute";
        ink.style.left = "0";
        ink.style.top = "0";
        ink.style.width = "100%";
        ink.style.height = "100%";
        ink.style.pointerEvents = editingRef.current ? "auto" : "none";
        ink.style.cursor = editingRef.current ? "crosshair" : "default";
        ink.style.touchAction = "none";
        wrap.appendChild(ink);
        host.appendChild(wrap);

        const context = canvas.getContext("2d");
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        const pageKey = String(pageNumber);
        await page.render({ canvasContext: context, viewport }).promise;
        requestAnimationFrame(() => {
          if (ink.isConnected) {
            paintStrokes(ink, notesRef.current.pages[pageKey]);
          }
        });

        let active = null;
        const redraw = () => {
          const stored = notesRef.current.pages[pageKey] || [];
          paintStrokes(ink, active ? [...stored, active] : stored);
        };
        ink.addEventListener("pointerdown", (event) => {
          if (!editingRef.current) return;
          event.preventDefault();
          ink.setPointerCapture(event.pointerId);
          active = { ...PEN, points: [pointOn(event, ink)] };
          redraw();
        });
        ink.addEventListener("pointermove", (event) => {
          if (!active) return;
          active.points.push(pointOn(event, ink));
          redraw();
        });
        const finish = () => {
          if (!active) return;
          const stroke = active;
          active = null;
          if (stroke.points.length < 2) {
            redraw();
            return;
          }
          const current = notesRef.current;
          current.pages[pageKey] = [...(current.pages[pageKey] || []), stroke];
          current.history.push(pageKey);
          writeScoreNotes(fileIdRef.current, current);
          redraw();
        };
        ink.addEventListener("pointerup", finish);
        ink.addEventListener("pointercancel", finish);
      }
    };

    draw().catch((err) => {
      if (!cancelled) {
        setError(err?.message || "No se pudo mostrar la partitura guardada.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [fileId]);

  return (
    <div className="h-[min(140vh,1800px)] overflow-auto bg-gray-100">
      {error ? (
        <p className="px-4 py-8 text-center text-sm text-rose-700">{error}</p>
      ) : null}
      <div ref={hostRef} />
    </div>
  );
});

export default LocalScoreView;
