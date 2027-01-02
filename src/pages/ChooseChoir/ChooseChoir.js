import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function ChooseChoir() {
  const { t, i18n } = useTranslation();
  const current = String(i18n.language || "es").startsWith("en") ? "en" : "es";

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-gradient-to-r from-red-400 to-orange-400 p-6">
      <div className="absolute top-4 right-4 flex gap-2">
        {["es", "en"].map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => i18n.changeLanguage(code)}
            className={`rounded px-2 py-1 text-sm ${
              current === code ? "bg-white text-red-600 font-semibold" : "bg-white/70 text-gray-700"
            }`}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="bg-white p-8 rounded-2xl shadow-lg text-center w-full max-w-md">
        <h1 className="text-3xl font-bold text-red-600 mb-6">
          {t("register.chooseTitle")}
        </h1>

        <div className="flex flex-col gap-4">
          <Link
            to="/create-choir"
            className="bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl transition duration-300"
          >
            {t("register.createTitle")}
          </Link>

          <Link
            to="/join-choir"
            className="bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl transition duration-300"
          >
            {t("register.joinChoir")}
          </Link>
        </div>
      </div>
    </div>
  );
}
