import { Download as DownloadIcon, Check as CheckIcon, Share as ShareIcon } from "lucide-react";
import usePwaInstall from "../../../hooks/usePwaInstall";

export default function InstallAppButton({
  choirName = "Coraxalia",
  collapsed = false,
}) {
  const { canInstall, installed, iosHint, promptInstall, isIos } = usePwaInstall();

  if (installed) {
    return (
      <div
        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/15 text-white text-sm ${
          collapsed ? "justify-center" : "justify-center md:justify-start"
        }`}
        title={`${choirName} ya está instalada`}
      >
        <CheckIcon size={18} className="shrink-0" />
        {!collapsed && <span className="hidden md:inline">App instalada</span>}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={promptInstall}
        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-[color:var(--accent-ink,#4c1d95)] hover:bg-white/90 transition text-sm font-semibold shadow-sm ${
          collapsed ? "justify-center" : "justify-center md:justify-start"
        }`}
        title={`Instalar ${choirName} en el teléfono`}
        aria-label={`Instalar ${choirName}`}
      >
        <DownloadIcon size={18} className="shrink-0" />
        {!collapsed && (
          <span className="hidden md:inline">
            {canInstall || isIos ? `Instalar ${choirName}` : "Instalar app"}
          </span>
        )}
      </button>

      {iosHint && !collapsed && (
        <p className="hidden md:block text-[11px] leading-snug text-white/85 px-1">
          iPhone: <ShareIcon size={10} className="inline" /> Compartir →{" "}
          <strong>Añadir a pantalla de inicio</strong>
        </p>
      )}
    </div>
  );
}
