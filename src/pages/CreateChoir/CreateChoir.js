import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "../../supabase/client";
import { useNavigate } from "react-router-dom";
import { persistChoirLogo, uploadChoirLogoFile } from "../../utils/choirBrand";

async function insertChoir(name, description) {
  return supabase
    .from("choirs")
    .insert([{ name, description }])
    .select("id, name, description")
    .single();
}

function LanguageButtons() {
  const { i18n } = useTranslation();
  const current = String(i18n.language || "es").startsWith("en") ? "en" : "es";

  return (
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
  );
}

export default function CreateChoir() {
  const { t } = useTranslation();
  const [choirName, setChoirName] = useState("");
  const [description, setDescription] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const handleLogo = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!logoFile) {
      alert(t("register.needPicture"));
      return;
    }

    setSaving(true);
    const { data: session } = await supabase.auth.getSession();
    const user = session?.session?.user;
    if (!user) {
      setSaving(false);
      alert(t("register.needLogin"));
      return;
    }

    const { data: choir, error } = await insertChoir(choirName, description);

    if (error || !choir?.id) {
      setSaving(false);
      alert(error?.message || t("register.createFailed"));
      return;
    }

    const { data: assigned, error: assignError } = await supabase
      .from("users")
      .update({
        role: "admin",
        choir_id: choir.id,
      })
      .eq("id", user.id)
      .select("id, role, choir_id")
      .maybeSingle();

    if (assignError || assigned?.choir_id !== choir.id || assigned?.role !== "admin") {
      setSaving(false);
      alert(assignError?.message || t("register.adminFailed"));
      return;
    }

    const { data: linked } = await supabase
      .from("choirs")
      .select("id, name")
      .eq("id", assigned.choir_id)
      .maybeSingle();

    if (!linked?.id || linked.id !== choir.id) {
      setSaving(false);
      alert(t("register.linkFailed"));
      return;
    }

    try {
      const logoUrl = await uploadChoirLogoFile(supabase, choir.id, logoFile);
      await persistChoirLogo(supabase, user.id, logoUrl);
    } catch (uploadError) {
      setSaving(false);
      alert(uploadError.message || t("register.pictureFailed"));
      navigate("/dashboard/admin");
      return;
    }

    navigate("/dashboard/admin");
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-r from-red-400 to-orange-400 p-6">
      <LanguageButtons />
      <form
        onSubmit={handleCreate}
        className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md flex flex-col gap-4"
      >
        <h1 className="text-3xl font-bold text-center text-red-600 mb-4">
          {t("register.createTitle")}
        </h1>

        <input
          type="text"
          value={choirName}
          onChange={(e) => setChoirName(e.target.value)}
          placeholder={t("register.choirName")}
          required
          className="border p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-400"
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("register.descriptionOptional")}
          className="border p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400"
        />

        <label className="text-sm font-medium text-gray-700">
          {t("register.picture")}
          <span className="block text-xs font-normal text-gray-500 mt-1">
            {t("register.pictureHint")}
          </span>
        </label>
        <input
          type="file"
          accept="image/*"
          required
          onChange={handleLogo}
          className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-orange-50 file:text-orange-800"
        />
        {logoPreview && (
          <img
            src={logoPreview}
            alt={t("register.pictureAlt")}
            className="w-24 h-24 rounded-2xl object-cover border mx-auto"
          />
        )}

        <button
          type="submit"
          disabled={saving}
          className="bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl transition duration-300 disabled:opacity-60"
        >
          {saving ? t("register.creating") : t("register.createSubmit")}
        </button>
      </form>
    </div>
  );
}
