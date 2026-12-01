import { useCallback, useEffect, useState } from "react";
import { isIos, isStandaloneDisplay } from "../utils/pwa";

let deferredPromptGlobal = null;

export default function usePwaInstall() {
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(isStandaloneDisplay());
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault();
      deferredPromptGlobal = event;
      setCanInstall(true);
    };

    const onInstalled = () => {
      deferredPromptGlobal = null;
      setCanInstall(false);
      setInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    if (isStandaloneDisplay()) setInstalled(true);
    if (isIos() && !isStandaloneDisplay()) setIosHint(true);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (deferredPromptGlobal) {
      deferredPromptGlobal.prompt();
      const result = await deferredPromptGlobal.userChoice;
      deferredPromptGlobal = null;
      setCanInstall(false);
      return result?.outcome === "accepted";
    }

    if (isIos()) {
      setIosHint(true);
      return false;
    }

    return false;
  }, []);

  return {
    canInstall: canInstall && !installed,
    installed,
    iosHint: iosHint && !installed,
    promptInstall,
    isIos: isIos(),
  };
}
