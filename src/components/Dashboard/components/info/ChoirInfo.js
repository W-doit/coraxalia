import { useEffect, useRef, useState } from "react";
import { supabase } from "../../../../supabase/client";
import { DATA_REFRESH_EVENT } from "../../../../utils/offlineData";
import { Pencil, Save, PlusCircle } from "lucide-react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";

function parseInfoBlocks(rules) {
  if (!rules) return { normas: "", equipo: "" };
  if (typeof rules === "string") return { normas: rules, equipo: "" };
  if (Array.isArray(rules)) {
    return {
      normas: rules
        .map((rule) => {
          if (typeof rule === "string") return rule;
          return [rule?.title, rule?.text].filter(Boolean).join("\n");
        })
        .filter(Boolean)
        .join("\n\n"),
      equipo: "",
    };
  }
  if (typeof rules === "object") {
    return {
      normas: String(rules.normas || rules.content || rules.text || ""),
      equipo: String(rules.equipo || rules.board || ""),
    };
  }
  return { normas: "", equipo: "" };
}

export default function ChoirInfo({ choirId: propChoirId }) {
  const [activeTab, setActiveTab] = useState("about");
  const [choirInfo, setChoirInfo] = useState(null);
  const [normas, setNormas] = useState("");
  const [equipo, setEquipo] = useState("");
  const [userRole, setUserRole] = useState("member");
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [choirId, setChoirId] = useState(propChoirId || null);
  const [saving, setSaving] = useState(false);
  const isEditingRef = useRef(false);
  isEditingRef.current = isEditing;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newChoirData, setNewChoirData] = useState({
    name: "",
    founded: "",
    description: "",
    director_name: "",
    director_bio: "",
    rehearsal_day: "Jueves y lunes",
    rehearsal_time: "",
    rehearsal_location: "Local de ensayo",
    rehearsal_address: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("role, choir_id")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("Error loading profile:", profileError);
        setLoading(false);
        return;
      }

      setUserRole(profile?.role || "member");
      const effectiveChoirId = propChoirId || profile?.choir_id;
      setChoirId(effectiveChoirId);

      if (!effectiveChoirId) {
        setLoading(false);
        return;
      }

      const { data: choir } = await supabase
        .from("choir_info")
        .select("*")
        .eq("choir_id", effectiveChoirId)
        .maybeSingle();

      if (choir) {
        const blocks = parseInfoBlocks(choir.rules);
        setChoirInfo(choir);
        setNormas(blocks.normas);

        if (blocks.equipo) {
          setEquipo(blocks.equipo);
        } else {
          const { data: boardData } = await supabase
            .from("choir_board")
            .select("name, position")
            .eq("choir_id", effectiveChoirId)
            .order("order_index");

          const legacy = (boardData || [])
            .map((m) => [m.name, m.position].filter(Boolean).join(" — "))
            .filter(Boolean)
            .join("\n");
          setEquipo(legacy);
        }
      } else {
        setChoirInfo(null);
        setNormas("");
        setEquipo("");
      }

      setLoading(false);
    };

    fetchData();
    const onRefresh = () => {
      if (!isEditingRef.current) fetchData();
    };
    window.addEventListener(DATA_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(DATA_REFRESH_EVENT, onRefresh);
  }, [propChoirId]);

  const handleSave = async () => {
    if (userRole !== "admin" || !choirId || !choirInfo) return;
    setSaving(true);

    const { error } = await supabase
      .from("choir_info")
      .update({
        name: choirInfo.name,
        founded: choirInfo.founded,
        description: choirInfo.description,
        director_name: choirInfo.director_name,
        director_bio: choirInfo.director_bio,
        rehearsal_day: choirInfo.rehearsal_day,
        rehearsal_time: choirInfo.rehearsal_time,
        rehearsal_location: choirInfo.rehearsal_location,
        rehearsal_address: choirInfo.rehearsal_address,
        rules: { normas, equipo },
      })
      .eq("choir_id", choirId);

    if (error) {
      console.error("Error saving choir info:", error);
      setSaving(false);
      return;
    }

    setIsEditing(false);
    setSaving(false);
  };

  const handleConfirmCreate = async () => {
    if (userRole !== "admin" || !choirId) return;

    const { data, error } = await supabase
      .from("choir_info")
      .insert([
        {
          choir_id: choirId,
          ...newChoirData,
          rules: { normas: "", equipo: "" },
        },
      ])
      .select()
      .single();

    if (!error && data) {
      setShowCreateModal(false);
      setChoirInfo(data);
      setNormas("");
      setEquipo("");
    } else {
      console.error("Error creating choir info:", error);
    }
  };

  if (loading) {
    return <p className="pt-8 pr-8 pb-8 text-center">Cargando información...</p>;
  }

  if (!choirId) {
    return (
      <p className="pt-8 pr-8 pb-8 text-center text-gray-600">
        No estás asignado a ningún coro. Contacta con el administrador.
      </p>
    );
  }

  if (!choirInfo && userRole === "admin") {
    return (
      <div className="pt-6 pr-6 pb-6 text-center">
        <p className="mb-4 text-gray-700 text-sm sm:text-base">
          Aún no hay ficha de información del coro. Créala para poder editar
          sobre nosotros, normas y equipo.
        </p>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded btn-brand text-sm sm:text-base"
        >
          <PlusCircle size={18} /> Crear información del coro
        </button>

        <Dialog
          open={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          className="relative z-50"
        >
          <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
          <div className="fixed inset-0 flex items-center justify-center p-2 sm:p-4">
            <DialogPanel className="bg-white rounded-xl shadow-lg p-4 sm:p-6 w-full max-w-lg space-y-4 overflow-y-auto max-h-[90vh]">
              <DialogTitle className="text-lg font-semibold text-center sm:text-left">
                Crear información del coro
              </DialogTitle>

              <div className="space-y-2">
                {Object.keys(newChoirData).map((key) => (
                  <div key={key}>
                    <label className="text-sm font-medium capitalize block mb-1">
                      {key.replaceAll("_", " ")}:
                    </label>
                    <input
                      className="border rounded w-full px-2 py-1 text-sm"
                      value={newChoirData[key]}
                      onChange={(e) =>
                        setNewChoirData({
                          ...newChoirData,
                          [key]: e.target.value,
                        })
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border rounded bg-gray-200 hover:bg-gray-300 text-sm"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmCreate}
                  className="px-4 py-2 rounded btn-brand text-sm"
                >
                  Crear
                </button>
              </div>
            </DialogPanel>
          </div>
        </Dialog>
      </div>
    );
  }

  if (!choirInfo && userRole !== "admin") {
    return (
      <p className="pt-6 pr-6 pb-6 text-center text-gray-600 text-sm sm:text-base">
        No hay información disponible del coro aún.
      </p>
    );
  }

  const canEdit = userRole === "admin";

  return (
    <div className="min-h-screen bg-white text-gray-800 pt-3 pr-3 pb-3 sm:pt-4 sm:pr-4 sm:pb-4 md:pt-8 md:pr-8 md:pb-8">
      <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl sm:text-3xl font-bold text-center sm:text-left w-full sm:w-auto">
          Información del Coro
        </h2>

        {canEdit && (
          <button
            onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
            disabled={saving}
            className="btn-brand flex items-center gap-2 text-sm sm:text-base disabled:opacity-60"
          >
            {isEditing ? (
              <>
                <Save size={16} /> {saving ? "Guardando..." : "Guardar"}
              </>
            ) : (
              <>
                <Pencil size={16} /> Editar
              </>
            )}
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2 justify-center sm:justify-start">
        {[
          { value: "about", label: "Sobre Nosotros" },
          { value: "rules", label: "Normas y Reglamento" },
          { value: "board", label: "Equipo Administrativo" },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`px-3 sm:px-4 py-2 rounded border text-sm sm:text-base ${
              activeTab === tab.value ? "btn-brand" : "btn-accent-soft"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "about" && (
        <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
          <div className="md:col-span-2 border p-3 sm:p-4 rounded">
            {isEditing && canEdit ? (
              <>
                <input
                  className="w-full font-semibold text-lg sm:text-xl mb-2 border-b"
                  value={choirInfo.name || ""}
                  onChange={(e) =>
                    setChoirInfo({ ...choirInfo, name: e.target.value })
                  }
                />
                <input
                  className="w-full text-sm text-gray-500 border-b"
                  value={choirInfo.founded || ""}
                  onChange={(e) =>
                    setChoirInfo({ ...choirInfo, founded: e.target.value })
                  }
                />
                <textarea
                  className="w-full mt-2 border rounded p-2 text-sm sm:text-base"
                  rows="4"
                  value={choirInfo.description || ""}
                  onChange={(e) =>
                    setChoirInfo({ ...choirInfo, description: e.target.value })
                  }
                />
              </>
            ) : (
              <>
                <h3 className="text-lg sm:text-xl font-semibold">
                  {choirInfo.name}
                </h3>
                <p className="text-sm text-gray-500">
                  Fundado en {choirInfo.founded}
                </p>
                <p className="mt-2 text-sm sm:text-base whitespace-pre-wrap">
                  {choirInfo.description}
                </p>
              </>
            )}
          </div>

          <div className="border p-3 sm:p-4 rounded">
            <h4 className="text-lg font-semibold mb-2">Director</h4>
            <div className="w-full text-sm sm:text-base">
              {isEditing && canEdit ? (
                <>
                  <input
                    className="font-medium border-b w-full"
                    value={choirInfo.director_name || ""}
                    onChange={(e) =>
                      setChoirInfo({
                        ...choirInfo,
                        director_name: e.target.value,
                      })
                    }
                  />
                  <textarea
                    className="text-sm text-gray-600 mt-2 border rounded p-2 w-full"
                    rows="3"
                    value={choirInfo.director_bio || ""}
                    onChange={(e) =>
                      setChoirInfo({
                        ...choirInfo,
                        director_bio: e.target.value,
                      })
                    }
                  />
                </>
              ) : (
                <>
                  <p className="font-medium">{choirInfo.director_name}</p>
                  <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
                    {choirInfo.director_bio}
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="border p-3 sm:p-4 rounded text-sm sm:text-base">
            <h4 className="text-lg font-semibold mb-2">Ensayos</h4>
            {isEditing && canEdit ? (
              <>
                <input
                  className="border-b w-full mb-2"
                  placeholder="Días"
                  value={choirInfo.rehearsal_day || ""}
                  onChange={(e) =>
                    setChoirInfo({ ...choirInfo, rehearsal_day: e.target.value })
                  }
                />
                <input
                  className="border-b w-full mb-2"
                  placeholder="Hora"
                  value={choirInfo.rehearsal_time || ""}
                  onChange={(e) =>
                    setChoirInfo({
                      ...choirInfo,
                      rehearsal_time: e.target.value,
                    })
                  }
                />
                <input
                  className="border-b w-full mb-2"
                  placeholder="Lugar"
                  value={choirInfo.rehearsal_location || ""}
                  onChange={(e) =>
                    setChoirInfo({
                      ...choirInfo,
                      rehearsal_location: e.target.value,
                    })
                  }
                />
                <textarea
                  className="border rounded p-2 w-full"
                  rows="2"
                  placeholder="Dirección"
                  value={choirInfo.rehearsal_address || ""}
                  onChange={(e) =>
                    setChoirInfo({
                      ...choirInfo,
                      rehearsal_address: e.target.value,
                    })
                  }
                />
              </>
            ) : (
              <>
                <p>
                  <span className="font-medium">Horario:</span>{" "}
                  {choirInfo.rehearsal_day}, {choirInfo.rehearsal_time}
                </p>
                <p>
                  <span className="font-medium">Ubicación:</span>{" "}
                  {choirInfo.rehearsal_location}
                </p>
                <p className="text-sm text-gray-600">
                  {choirInfo.rehearsal_address}
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === "rules" && (
        <div className="border p-3 sm:p-4 rounded text-sm sm:text-base">
          <h3 className="text-xl font-semibold mb-3">
            Normas y Reglamento del Coro
          </h3>
          {isEditing && canEdit ? (
            <textarea
              className="border rounded p-3 w-full min-h-[280px] leading-relaxed"
              placeholder="Escribe aquí el reglamento completo..."
              value={normas}
              onChange={(e) => setNormas(e.target.value)}
            />
          ) : normas ? (
            <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
              {normas}
            </div>
          ) : (
            <p className="text-gray-500">Aún no hay normas publicadas.</p>
          )}
        </div>
      )}

      {activeTab === "board" && (
        <div className="border p-3 sm:p-4 rounded text-sm sm:text-base">
          <h3 className="text-xl font-semibold mb-3">Equipo Administrativo</h3>
          {isEditing && canEdit ? (
            <textarea
              className="border rounded p-3 w-full min-h-[280px] leading-relaxed"
              placeholder="Escribe aquí el equipo administrativo..."
              value={equipo}
              onChange={(e) => setEquipo(e.target.value)}
            />
          ) : equipo ? (
            <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
              {equipo}
            </div>
          ) : (
            <p className="text-gray-500">
              Aún no hay información del equipo administrativo.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
