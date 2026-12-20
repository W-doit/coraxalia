import React from "react";
import { ExternalLink, FileText } from "lucide-react";
import { getScoreOpenUrl, getScoreUrl } from "../../../data/scores";

export default function ScoreLink({ title, className = "" }) {
  const url = getScoreOpenUrl(title);
  const hasExactScore = Boolean(getScoreUrl(title));

  if (!hasExactScore || !url) {
    return (
      <span className={`text-inherit ${className}`} title="Partitura pendiente de enlace">
        {title}
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 underline underline-offset-2 hover:opacity-80 ${className}`}
      title={hasExactScore ? "Abrir partitura en Google Drive" : "Abrir carpeta de partituras"}
    >
      <FileText className="h-3.5 w-3.5 shrink-0" />
      <span>{title}</span>
      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
    </a>
  );
}
