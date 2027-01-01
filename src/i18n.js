import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./data/locales/en.json";
import es from "./data/locales/es.json";

const LANGUAGE_KEY = "coraxalia_lang";

function savedLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === "en" || saved === "es") return saved;
  } catch {
    /* Private mode can block storage; Spanish stays the default. */
  }
  return "es";
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es }
  },
  lng: savedLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false }
});

function applyDocumentLanguage(lng) {
  const next = String(lng || "").startsWith("en") ? "en" : "es";
  if (typeof document !== "undefined") {
    document.documentElement.lang = next;
  }
  try {
    localStorage.setItem(LANGUAGE_KEY, next);
  } catch {
    /* The choice still applies until the page is closed. */
  }
}

applyDocumentLanguage(savedLanguage());

i18n.on("languageChanged", (lng) => {
  applyDocumentLanguage(lng);
});

export default i18n;
