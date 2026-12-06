import React, { useEffect, useRef, useState } from "react";
import { Facebook, Instagram } from "lucide-react";
import { supabase } from "../../../../supabase/client";
import { DATA_REFRESH_EVENT } from "../../../../utils/offlineData";
import { assignRosterSeat, getSeatLabel } from "../../../../utils/rosterSeats";

function socialHref(value, site) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return text;
  return `https://${site}/${text.replace(/^@/, "")}`;
}

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const editingRef = useRef(false);
  editingRef.current = editing;

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user;
      if (!currentUser) return;

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", currentUser.id)
        .single();

      if (error) console.error(error);
      else {
        setUser(currentUser);
        setProfile(data);
      }
      setLoading(false);
    };

    loadProfile();
    const onRefresh = () => {
      if (!editingRef.current) loadProfile();
    };
    window.addEventListener(DATA_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(DATA_REFRESH_EVENT, onRefresh);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = async (e) => {
    setUploading(true);
    const file = e.target.files[0];
    if (!file || !user?.id) {
      setUploading(false);
      return;
    }

    const ext = file.name.split(".").pop();
    const filePath = `${user.id}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      console.error(uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
    const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

    const { error: updateError } = await supabase
      .from("users")
      .update({ image_url: publicUrl })
      .eq("id", user.id);

    if (updateError) {
      console.error(updateError.message);
    } else {
      setProfile((prev) => ({ ...prev, image_url: publicUrl }));
      window.dispatchEvent(new Event("profile-updated"));
    }

    setUploading(false);
  };

  const handleSubmit = async () => {
    const { nombre, email, cuerda, localidad, fecha_nacimiento, choir_id } =
      profile;
    const payload = {
      nombre,
      email,
      cuerda,
      localidad,
      fecha_nacimiento,
      sobre_mi: profile.sobre_mi || "",
      instagram: profile.instagram || "",
      facebook: profile.facebook || "",
    };
    let { error } = await supabase
      .from("users")
      .update(payload)
      .eq("id", user.id)
      .select("sobre_mi, instagram, facebook")
      .single();
    if (error && /sobre_mi|instagram|facebook/i.test(error.message || "")) {
      setSaveError(
        "Sobre mí, Instagram y Facebook no se han guardado: faltan las columnas en la base de datos. El resto del perfil sí se puede guardar."
      );
      const rest = { ...payload };
      delete rest.sobre_mi;
      delete rest.instagram;
      delete rest.facebook;
      ({ error } = await supabase.from("users").update(rest).eq("id", user.id));
      if (!error) setEditing(true);
      return;
    }

    if (error) {
      console.error(error.message);
      setSaveError(error.message || "No se pudo guardar el perfil.");
      return;
    }
    setSaveError("");

    // Claim a fixed hemicycle seat for this cuerda (replaces a fake placeholder)
    let roster_seat_id = profile.roster_seat_id;
    if (cuerda && choir_id) {
      const assigned = await assignRosterSeat(supabase, user.id, {
        cuerda,
        choirId: choir_id,
        forceReassign: Boolean(
          profile.roster_seat_id &&
            getSeatLabel(profile.roster_seat_id)?.cuerda !== cuerda
        ),
      });
      if (assigned.seatId) {
        roster_seat_id = assigned.seatId;
      }
    }

    setProfile((prev) => ({ ...prev, roster_seat_id }));
    setEditing(false);
    window.dispatchEvent(new Event("profile-updated"));
  };

  if (loading || !profile) {
    return <div className="p-10 text-center text-gray-600">Cargando perfil...</div>;
  }

  return (
    <div className="pt-6 pr-6 pb-6 max-w-5xl mx-auto text-gray-800">
      <h2 className="text-3xl font-bold mb-6">Mi Perfil</h2>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Left: Avatar + Info */}
        <div className="flex flex-col items-center space-y-4">
          <div className="relative w-32 h-32">
            <img
              src={profile.image_url || "/placeholder-avatar.png"}
              alt="Avatar"
              className="w-32 h-32 rounded-full object-cover border border-gray-300"
            />
            {editing && (
              <>
                <label
                  htmlFor="avatar-upload"
                  className="absolute bottom-0 right-0 btn-brand text-xs px-2 py-1 rounded-full cursor-pointer"
                >
                  Cambiar
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </>
            )}
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold">{profile.nombre}</p>
            <p className="text-sm text-gray-600">{profile.email}</p>
            <p className="text-sm mt-1 text-gray-500">
              Miembro desde:{" "}
              {new Date(profile.fecha_ingreso).toLocaleDateString("es-ES")}
            </p>
          </div>
        </div>

        {/* Right: Form */}
        <div className="md:col-span-2 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1 font-medium">Nombre</label>
              <input
                name="nombre"
                value={profile.nombre}
                onChange={handleChange}
                disabled={!editing}
                className="w-full p-2 rounded border border-gray-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-sm mb-1 font-medium">Correo</label>
              <input
                name="email"
                value={profile.email}
                onChange={handleChange}
                disabled={!editing}
                className="w-full p-2 rounded border border-gray-300 bg-white"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1 font-medium">Cuerda</label>
              <select
                name="cuerda"
                value={profile.cuerda || ""}
                onChange={handleChange}
                disabled={!editing}
                className="w-full p-2 rounded border border-gray-300 bg-white"
              >
                <option value="">Selecciona tu cuerda</option>
                {[
                  "soprano1",
                  "soprano2",
                  "contraalto1",
                  "contraalto2",
                  "tenor1",
                  "tenor2",
                  "bajo1",
                  "bajo2",
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1 font-medium">Fecha de nacimiento</label>
              <input
                type="date"
                name="fecha_nacimiento"
                value={profile.fecha_nacimiento || ""}
                onChange={handleChange}
                disabled={!editing}
                className="w-full p-2 rounded border border-gray-300 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1 font-medium">Localidad</label>
            <input
              name="localidad"
              value={profile.localidad}
              onChange={handleChange}
              disabled={!editing}
              className="w-full p-2 rounded border border-gray-300 bg-white"
            />
          </div>

          <div>
            <label className="block text-sm mb-1 font-medium" htmlFor="sobre-mi">
              Sobre mí
            </label>
            <textarea
              id="sobre-mi"
              name="sobre_mi"
              rows={4}
              value={profile.sobre_mi || ""}
              onChange={handleChange}
              disabled={!editing}
              placeholder="Formación, aficiones, etc."
              className="w-full p-2 rounded border border-gray-300 bg-white placeholder:text-gray-400 disabled:bg-white"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1 font-medium" htmlFor="instagram">
                Instagram
              </label>
              <div className="flex items-center gap-2">
                {socialHref(profile.instagram, "instagram.com") ? (
                  <a
                    href={socialHref(profile.instagram, "instagram.com")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-700 hover:text-gray-900"
                    aria-label="Abrir Instagram"
                  >
                    <Instagram className="h-5 w-5" />
                  </a>
                ) : (
                  <Instagram className="h-5 w-5 text-gray-500" />
                )}
                <input
                  id="instagram"
                  name="instagram"
                  value={profile.instagram || ""}
                  onChange={handleChange}
                  disabled={!editing}
                  placeholder="@usuario"
                  className="w-full p-2 rounded border border-gray-300 bg-white placeholder:text-gray-400 disabled:bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm mb-1 font-medium" htmlFor="facebook">
                Facebook
              </label>
              <div className="flex items-center gap-2">
                {socialHref(profile.facebook, "facebook.com") ? (
                  <a
                    href={socialHref(profile.facebook, "facebook.com")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-700 hover:text-gray-900"
                    aria-label="Abrir Facebook"
                  >
                    <Facebook className="h-5 w-5" />
                  </a>
                ) : (
                  <Facebook className="h-5 w-5 text-gray-500" />
                )}
                <input
                  id="facebook"
                  name="facebook"
                  value={profile.facebook || ""}
                  onChange={handleChange}
                  disabled={!editing}
                  placeholder="usuario o enlace"
                  className="w-full p-2 rounded border border-gray-300 bg-white placeholder:text-gray-400 disabled:bg-white"
                />
              </div>
            </div>
          </div>

          {saveError && (
            <p className="text-sm text-rose-700">{saveError}</p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 mt-6">
            {editing ? (
              <>
                <button
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSubmit}
                  className="px-4 py-2 rounded btn-brand"
                >
                  Guardar
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="px-4 py-2 rounded btn-accent"
              >
                Editar perfil
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
