import { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf";
import { readLocalScore } from "../../../../utils/localScores";

GlobalWorkerOptions.workerSrc = `${process.env.PUBLIC_URL || ""}/pdf.worker.min.js`;

export default function LocalScoreView({ fileId }) {
  const hostRef = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !fileId) return undefined;
    let cancelled = false;
    setError("");
    host.replaceChildren();

    const draw = async () => {
      const data = await readLocalScore(fileId);
      if (cancelled) return;
      if (!data) {
        setError("No hay una copia guardada de esta partitura.");
        return;
      }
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
        const canvas = document.createElement("canvas");
        const ratio = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * ratio);
        canvas.height = Math.floor(viewport.height * ratio);
        canvas.style.width = "100%";
        canvas.style.height = "auto";
        canvas.style.display = "block";
        canvas.style.background = "#fff";
        host.appendChild(canvas);
        const context = canvas.getContext("2d");
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        await page.render({ canvasContext: context, viewport }).promise;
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
}
