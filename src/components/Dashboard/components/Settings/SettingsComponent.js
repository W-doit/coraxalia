import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "../../../../supabase/client";
import { applyBrandTheme } from "../../../../utils/brandTheme";
import {
  fetchChoirBrand,
  persistChoirLogo,
  uploadChoirLogoFile,
} from "../../../../utils/choirBrand";
import { DATA_REFRESH_EVENT } from "../../../../utils/offlineData";

const THEME_COLORS = [
  { id: "orange", value: "#f97316" },
  { id: "coral", value: "#ea580c" },
  { id: "amber", value: "#d97706" },
  { id: "red", value: "#dc2626" },
  { id: "terracotta", value: "#c2410c" },
  { id: "blue", value: "#2563eb" },
  { id: "navy", value: "#1d4ed8" },
  { id: "purple", value: "#6d28d9" },
];

export default function Configuration({ user, setThemeColor }) {
  const { t } = useTranslation();
  const [selectedColor, setSelectedColor] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user?.id) return;

    const loadConfiguration = async () => {
      const { data, error } = await supabase
        .from("configuration")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("Fetch error:", error);
        return;
      }

      if (!data) {
        const { data: newConfig, error: insertError } = await supabase
          .from("configuration")
          .insert([{ user_id: user.id, theme_color: "#f97316", logo_url: "" }])
          .select()
          .single();

        if (insertError) {
          console.error("Error creating default config:", insertError);
          return;
        }
        setSelectedColor(newConfig.theme_color);
        setLogoUrl(newConfig.logo_url);
        setThemeColor(newConfig.theme_color);
        localStorage.setItem("theme_color", newConfig.theme_color);
      } else {
        setSelectedColor(data.theme_color || "#f97316");
        const brand = await fetchChoirBrand(supabase, user.id);
        setLogoUrl(brand?.logoUrl || data.logo_url || "");
        setThemeColor(data.theme_color || "#f97316");
        localStorage.setItem("theme_color", data.theme_color || "#f97316");
      }
    };

    loadConfiguration();
    window.addEventListener(DATA_REFRESH_EVENT, loadConfiguration);
    return () => window.removeEventListener(DATA_REFRESH_EVENT, loadConfiguration);
  }, [user?.id, setThemeColor]);

  const handleColorSelect = (colorValue) => {
    setSelectedColor(colorValue);
    setThemeColor(colorValue);
    applyBrandTheme(colorValue);
  };

  const handleLogoUpload = async (event) => {
    try {
      setUploading(true);
      setMessage("");
      const file = event.target.files[0];
      if (!file) return;

      const { data: profile } = await supabase
        .from("users")
        .select("choir_id")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile?.choir_id) {
        throw new Error(t("settings.noChoir"));
      }

      const uploadedUrl = await uploadChoirLogoFile(supabase, profile.choir_id, file);
      setLogoUrl(uploadedUrl);
      await persistChoirLogo(supabase, user.id, uploadedUrl);
      window.dispatchEvent(new Event("choir-logo-updated"));
      setMessage(t("settings.logoSaved"));
    } catch (error) {
      console.error(error);
      setMessage(t("settings.logoError"));
    } finally {
      setUploading(false);
    }
  };

  const saveConfiguration = async () => {
    if (!user?.id) {
      setMessage(t("settings.missingUser"));
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const { error } = await supabase
        .from("configuration")
        .upsert(
          [
            {
              user_id: user.id,
              theme_color: selectedColor,
              logo_url: logoUrl,
            },
          ],
          { onConflict: "user_id" }
        );

      if (error) throw error;

      if (logoUrl) await persistChoirLogo(supabase, user.id, logoUrl);
      window.dispatchEvent(new Event("choir-logo-updated"));

      setMessage(t("settings.saved"));
      localStorage.setItem("theme_color", selectedColor);
      window.dispatchEvent(new Event("config-updated"));
    } catch (error) {
      console.error(error);
      setMessage(t("settings.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto mt-10 bg-white shadow-md rounded-xl p-6 border border-gray-200">
      <h2 className="text-2xl font-semibold mb-6 text-gray-800">{t("settings.title")}</h2>

      <div className="mb-6">
        <p className="font-medium text-gray-700 mb-2">{t("settings.theme")}</p>
        <div className="flex gap-3 flex-wrap">
          {THEME_COLORS.map((color) => (
            <button
              key={color.value}
              type="button"
              title={t(`settings.colors.${color.id}`)}
              aria-label={t(`settings.colors.${color.id}`)}
              onClick={() => handleColorSelect(color.value)}
              className={`w-10 h-10 rounded-full border-2 transition transform hover:scale-110 ${
                selectedColor === color.value
                  ? "border-black scale-110"
                  : "border-gray-300"
              }`}
              style={{ backgroundColor: color.value }}
            />
          ))}
        </div>
      </div>

      <div className="mb-6">
        <p className="font-medium text-gray-700 mb-2">{t("settings.logo")}</p>
        <input
          type="file"
          accept="image/*"
          onChange={handleLogoUpload}
          disabled={uploading}
          className="block w-full text-sm text-gray-600
            file:mr-4 file:py-2 file:px-4
            file:rounded-md file:border-0
            file:text-sm file:font-semibold
            file:bg-orange-50 file:text-orange-800
            hover:file:bg-orange-100"
        />
        {logoUrl && (
          <div className="mt-4">
            <img
              src={logoUrl}
              alt={t("settings.preview")}
              className="w-32 h-32 object-contain border rounded-md"
            />
          </div>
        )}
      </div>

      <button
        onClick={saveConfiguration}
        disabled={saving}
        className="btn-brand w-full font-semibold"
      >
        {saving ? t("settings.saving") : t("settings.save")}
      </button>

      {message && <p className="mt-4 text-center text-sm text-gray-700">{message}</p>}
    </div>
  );
}
