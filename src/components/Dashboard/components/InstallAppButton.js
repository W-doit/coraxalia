import {
  Download as DownloadIcon,
  Check as CheckIcon,
  Share as ShareIcon,
  MoreVertical,
} from "lucide-react";
import usePwaInstall from "../../../hooks/usePwaInstall";
import { installedAppName } from "../../../utils/pwa";
import { requestAlertPermission } from "../../../utils/choirAlerts";

export default function InstallAppButton({
  choirName = "Coraxalia",
  collapsed = false,
}) {
  const {
    canInstall,
    installed,
    showManualHelp,
    needsManualHelp,
    isIos,
    isAndroid,
    promptInstall,
    dismissManualHelp,
  } = usePwaInstall();

  const appName = installedAppName(choirName);

  if (installed) {
    return (
      <div
        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/15 text-white text-sm ${
          collapsed ? "justify-center" : "justify-start"
        }`}
        title={`${appName} ya está instalada`}
      >
        <CheckIcon size={18} className="shrink-0" />
        {!collapsed && <span>App instalada</span>}
      </div>
    );
  }

  const label = canInstall
    ? `Instalar ${appName}`
    : needsManualHelp
      ? `Cómo instalar`
      : `Instalar ${appName}`;

  const androidHelp = `Para instalar ${appName} en Android (Chrome):\n\n1. Toca el menú ⋮ arriba a la derecha\n2. Elige “Instalar app” o “Añadir a la pantalla de inicio”\n3. Confirma\n\nSi no ves esa opción, abre la web en Chrome (no el navegador del fabricante).`;

  const onInstallClick = async () => {
    requestAlertPermission();
    const accepted = await promptInstall();
    if (accepted) return;
    if (collapsed) {
      if (isIos) {
        window.alert(
          `Para instalar ${appName} en iPad/iPhone:\n\n1. Toca Compartir\n2. “Añadir a pantalla de inicio”\n3. Confirma Añadir`
        );
      } else {
        window.alert(androidHelp);
      }
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onInstallClick}
        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-[color:var(--accent-ink,#4c1d95)] hover:bg-white/90 transition text-sm font-semibold shadow-sm ${
          collapsed ? "justify-center" : "justify-start"
        }`}
        title={label}
        aria-label={label}
        aria-expanded={showManualHelp}
      >
        <DownloadIcon size={18} className="shrink-0" />
        {!collapsed && <span>{label}</span>}
      </button>

      {showManualHelp && !collapsed && (
        <div className="rounded-lg bg-black/25 px-3 py-2 text-[11px] leading-snug text-white/95 space-y-1.5">
          {isIos ? (
            <>
              <p className="font-semibold">En iPad / iPhone (Safari):</p>
              <ol className="list-decimal list-inside space-y-1 text-white/90">
                <li>
                  Toca <ShareIcon size={11} className="inline -mt-0.5" />{" "}
                  <strong>Compartir</strong>
                </li>
                <li>
                  Elige <strong>Añadir a pantalla de inicio</strong>
                </li>
                <li>
                  Confirma <strong>Añadir</strong>
                </li>
              </ol>
            </>
          ) : (
            <>
              <p className="font-semibold">
                {isAndroid ? "En tablet Android (Chrome):" : "Desde el navegador:"}
              </p>
              <ol className="list-decimal list-inside space-y-1 text-white/90">
                <li>
                  Toca el menú{" "}
                  <MoreVertical size={11} className="inline -mt-0.5" /> arriba a
                  la derecha
                </li>
                <li>
                  Elige <strong>Instalar app</strong> o{" "}
                  <strong>Añadir a la pantalla de inicio</strong>
                </li>
                <li>Confirma la instalación</li>
              </ol>
              <p className="text-white/75 pt-0.5">
                Usa <strong>Chrome</strong> (no Samsung Internet / Firefox si no
                aparece la opción).
              </p>
            </>
          )}
          <button
            type="button"
            onClick={dismissManualHelp}
            className="text-white/70 underline underline-offset-2"
          >
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
}
