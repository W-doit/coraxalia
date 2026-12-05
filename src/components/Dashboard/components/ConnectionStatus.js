import { useEffect, useState } from "react";
import { DATA_REFRESH_EVENT } from "../../../utils/offlineData";

export default function ConnectionStatus({ collapsed = false }) {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => {
      setOnline(false);
      setSyncing(false);
    };
    const onRefresh = () => {
      if (navigator.onLine) setSyncing(true);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener(DATA_REFRESH_EVENT, onRefresh);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener(DATA_REFRESH_EVENT, onRefresh);
    };
  }, []);

  useEffect(() => {
    if (!syncing) return undefined;
    const timer = setTimeout(() => setSyncing(false), 2500);
    return () => clearTimeout(timer);
  }, [syncing]);

  const label = !online
    ? "Sin conexión · datos guardados"
    : syncing
      ? "Actualizando datos…"
      : "En línea";
  const dot = !online ? "bg-amber-300" : "bg-emerald-300";

  return (
    <div
      className={`flex items-center gap-2 text-xs text-white/80 ${
        collapsed ? "justify-center" : ""
      }`}
      title={
        online
          ? "Con conexión se descarga la última información."
          : "Sin conexión se muestran los últimos datos descargados. Al volver en línea se actualizan."
      }
    >
      <span className={`h-2 w-2 rounded-full shrink-0 ${dot}`} />
      {!collapsed && <span className="truncate">{label}</span>}
    </div>
  );
}
