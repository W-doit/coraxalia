import React from "react";
import { ExternalLink, FileText } from "lucide-react";
import { getScoreOpenUrl, getScoreUrl } from "../../../data/scores";
import ScoreTitle from "./ScoreTitle";

export default function ScoreLink({ title, url: savedUrl = "", className = "" }) {
  const uploadedUrl = String(savedUrl || "").trim();
  const catalogUrl = getScoreUrl(title);
  const url = uploadedUrl || getScoreOpenUrl(title);
  const hasScore = Boolean(uploadedUrl || catalogUrl);

  if (!hasScore || !url) {
    return (
      <ScoreTitle className={`text-inherit ${className}`} title="Partitura pendiente de enlace">
        {title}
      </ScoreTitle>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      translate="no"
      className={`notranslate inline-flex items-center gap-1 underline underline-offset-2 hover:opacity-80 ${className}`}
      title={uploadedUrl ? "Abrir partitura" : "Abrir partitura en Google Drive"}
    >
      <FileText className="h-3.5 w-3.5 shrink-0" />
      <ScoreTitle>{title}</ScoreTitle>
      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
    </a>
  );
}
