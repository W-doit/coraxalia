import { useState } from "react";
import { supabase } from "../../supabase/client";
import { useNavigate } from "react-router-dom";
import { persistChoirLogo, uploadChoirLogoFile } from "../../utils/choirBrand";

async function insertChoir(name, description) {
  // The live choirs table may not have logo_url yet. The picture is saved after the row exists.
  return supabase
    .from("choirs")
    .insert([{ name, description }])
    .select("id, name, description")
    .single();
}

export default function CreateChoir() {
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
      alert("Add the choir picture. It becomes the app icon.");
      return;
    }

    setSaving(true);
    const { data: session } = await supabase.auth.getSession();
    const user = session?.session?.user;
    if (!user) {
      setSaving(false);
      alert("Log in before creating a choir.");
      return;
    }

    const { data: choir, error } = await insertChoir(choirName, description);

    if (error || !choir?.id) {
      setSaving(false);
      alert(error?.message || "The choir could not be created.");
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
      alert(
        assignError?.message ||
          "The choir was created, but this account could not be made its admin."
      );
      return;
    }

    const { data: linked } = await supabase
      .from("choirs")
      .select("id, name")
      .eq("id", assigned.choir_id)
      .maybeSingle();

    if (!linked?.id || linked.id !== choir.id) {
      setSaving(false);
      alert("This account was not linked to the new choir.");
      return;
    }

    try {
      const logoUrl = await uploadChoirLogoFile(supabase, choir.id, logoFile);
      await persistChoirLogo(supabase, user.id, logoUrl);
    } catch (uploadError) {
      setSaving(false);
      alert(uploadError.message || "The choir was created, but the picture could not be saved.");
      navigate("/dashboard/admin");
      return;
    }

    navigate("/dashboard/admin");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-red-400 to-orange-400 p-6">
      <form
        onSubmit={handleCreate}
        className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md flex flex-col gap-4"
      >
        <h1 className="text-3xl font-bold text-center text-red-600 mb-4">
          Create New Choir
        </h1>

        <input
          type="text"
          value={choirName}
          onChange={(e) => setChoirName(e.target.value)}
          placeholder="Choir Name"
          required
          className="border p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-400"
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          className="border p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400"
        />

        <label className="text-sm font-medium text-gray-700">
          Choir picture
          <span className="block text-xs font-normal text-gray-500 mt-1">
            This picture is the icon on the choir tab and on the installed app.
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
            alt="Choir logo"
            className="w-24 h-24 rounded-2xl object-cover border mx-auto"
          />
        )}

        <button
          type="submit"
          disabled={saving}
          className="bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl transition duration-300 disabled:opacity-60"
        >
          {saving ? "Creating..." : "Create Choir"}
        </button>
      </form>
    </div>
  );
}
