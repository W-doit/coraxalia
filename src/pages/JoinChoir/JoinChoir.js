import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "../../supabase/client";
import { useNavigate } from "react-router-dom";

export default function JoinChoir() {
  const { t, i18n } = useTranslation();
  const current = String(i18n.language || "es").startsWith("en") ? "en" : "es";
  const [choirs, setChoirs] = useState([]);
  const [selectedChoir, setSelectedChoir] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchChoirs = async () => {
      const { data, error } = await supabase.from("choirs").select("*");
      if (!error) setChoirs(data);
    };
    fetchChoirs();
  }, []);

  const handleJoin = async (e) => {
    e.preventDefault();

    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session.user;

    const { data: existingAdmin } = await supabase
      .from("users")
      .select("*")
      .eq("choir_id", selectedChoir)
      .eq("role", "admin")
      .maybeSingle();

    const newRole = existingAdmin ? "member" : "admin";

    await supabase
      .from("users")
      .update({
        role: newRole,
        choir_id: selectedChoir,
      })
      .eq("id", user.id);

    navigate(newRole === "admin" ? "/dashboard/admin" : "/dashboard/member");
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-r from-red-400 to-orange-400 p-6">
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
      <form
        onSubmit={handleJoin}
        className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md flex flex-col gap-4"
      >
        <h2 className="text-2xl font-bold text-center text-red-600">
          {t("register.joinTitle")}
        </h2>

        <select
          value={selectedChoir}
          onChange={(e) => setSelectedChoir(e.target.value)}
          required
          className="border p-3 rounded-xl"
        >
          <option value="">{t("register.joinSelect")}</option>
          {choirs.map((choir) => (
            <option key={choir.id} value={choir.id}>
              {choir.name}
            </option>
          ))}
        </select>

        <button className="bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl">
          {t("register.joinSubmit")}
        </button>
      </form>
    </div>
  );
}
