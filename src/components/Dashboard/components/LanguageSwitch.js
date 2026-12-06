import { useTranslation } from "react-i18next";

export default function LanguageSwitch({ collapsed = false }) {
  const { i18n } = useTranslation();
  const current = String(i18n.language || "es").startsWith("en") ? "en" : "es";

  const buttonClass = (code) =>
    `rounded px-2 py-1 text-xs ${
      current === code ? "bg-white text-gray-900 font-semibold" : "text-white/80 hover:bg-white/15"
    }`;

  return (
    <div
      className={`flex items-center ${collapsed ? "flex-col gap-1" : "gap-1"}`}
      role="group"
      aria-label={current === "en" ? "Language" : "Idioma"}
    >
      <button type="button" className={buttonClass("es")} onClick={() => i18n.changeLanguage("es")}>
        ES
      </button>
      <button type="button" className={buttonClass("en")} onClick={() => i18n.changeLanguage("en")}>
        EN
      </button>
    </div>
  );
}
