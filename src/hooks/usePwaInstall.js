import { useCallback, useEffect, useState } from "react";
import {
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  isAndroid,
  isIos,
  isStandaloneDisplay,
  needsManualInstall,
  onInstallPromptChange,
} from "../utils/pwa";

export default function usePwaInstall() {
  const [canInstall, setCanInstall] = useState(
    () => Boolean(getDeferredInstallPrompt()) && !isStandaloneDisplay()
  );
  const [installed, setInstalled] = useState(isStandaloneDisplay());
  const [showManualHelp, setShowManualHelp] = useState(false);

  useEffect(() => {
    if (isStandaloneDisplay()) {
      setInstalled(true);
      setCanInstall(false);
    }

    const sync = (prompt) => {
      setCanInstall(Boolean(prompt) && !isStandaloneDisplay());
      if (prompt) setShowManualHelp(false);
    };

    // Pick up prompt captured before this hook mounted (login → dashboard)
    sync(getDeferredInstallPrompt());

    const unsubscribe = onInstallPromptChange(sync);

    const onInstalled = () => {
      clearDeferredInstallPrompt();
      setCanInstall(false);
      setInstalled(true);
      setShowManualHelp(false);
    };
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      unsubscribe();
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (isStandaloneDisplay()) {
      setInstalled(true);
      return true;
    }

    const deferred = getDeferredInstallPrompt();
    if (deferred) {
      try {
        deferred.prompt();
        const result = await deferred.userChoice;
        clearDeferredInstallPrompt();
        setCanInstall(false);
        if (result?.outcome === "accepted") {
          setInstalled(true);
          return true;
        }
        // User dismissed — they can still install from Chrome menu
        setShowManualHelp(true);
        return false;
      } catch {
        clearDeferredInstallPrompt();
        setCanInstall(false);
      }
    }

    // No deferred prompt yet (common after login on Android) — show Chrome steps
    setShowManualHelp(true);
    return false;
  }, []);

  return {
    canInstall: canInstall && !installed,
    installed,
    showManualHelp: showManualHelp && !installed,
    needsManualHelp: (needsManualInstall() || showManualHelp) && !installed,
    isIos: isIos(),
    isAndroid: isAndroid(),
    promptInstall,
    dismissManualHelp: () => setShowManualHelp(false),
  };
}
