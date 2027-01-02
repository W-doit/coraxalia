import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "../../../../supabase/client";
import { DATA_REFRESH_EVENT } from "../../../../utils/offlineData";
import { resolveChoirCopy } from "../../../../data/choirInfoCopy";
import { loadChoirScope } from "../../../../utils/choirScope";
import { Facebook, Instagram, Pencil, PlusCircle, Save, X } from "lucide-react";
import ChoirSemicircle from "../ChoirSemicircle";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";

const VOICE_LABEL = {
  soprano1: "Soprano 1",
  soprano2: "Soprano 2",
  contraalto1: "Contraalto 1",
  contraalto2: "Contraalto 2",
  tenor1: "Tenor 1",
  tenor2: "Tenor 2",
  bajo1: "Bajo 1",
  bajo2: "Bajo 2",
};

function memberName(member, fallback) {
  return member.nombre || member.username || fallback;
}

function voiceLabel(cuerda, t) {
  if (!cuerda) return "";
  return t(`choirInfo.voices.${cuerda}`, {
    defaultValue: VOICE_LABEL[cuerda] || cuerda,
  });
}

function socialHref(value, site) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return text;
  return `https://${site}/${text.replace(/^@/, "")}`;
}

function MemberDialog({ member, onClose, t }) {
  const name = member ? memberName(member, t("choirInfo.memberFallback")) : "";
  const instagram = member ? socialHref(member.instagram, "instagram.com") : "";
  const facebook = member ? socialHref(member.facebook, "facebook.com") : "";

  return (
    <Dialog open={Boolean(member)} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="bg-white rounded-xl shadow-lg p-5 w-full max-w-md max-h-[90vh] overflow-y-auto">
          {member && (
            <>
              <div className="flex items-start gap-3">
                {member.image_url ? (
                  <img
                    src={member.image_url}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-full object-cover border border-gray-200"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-lg font-medium text-gray-500">
                    {name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-lg font-semibold text-gray-900">
                    {name}
                  </DialogTitle>
                  {voiceLabel(member.cuerda, t) && (
                    <p className="text-sm text-gray-500">{voiceLabel(member.cuerda, t)}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded p-1 text-gray-500 hover:bg-gray-100"
                  aria-label={t("choirInfo.closeMember")}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {member.sobre_mi?.trim() && (
                <p className="mt-4 text-sm text-gray-700 whitespace-pre-wrap">
                  {member.sobre_mi}
                </p>
              )}
              {(instagram || facebook) && (
                <div className="mt-4 flex items-center gap-3">
                  {instagram && (
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm text-gray-700 hover:text-gray-900"
                    >
                      <Instagram className="h-4 w-4" />
                      Instagram
                    </a>
                  )}
                  {facebook && (
                    <a
                      href={facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm text-gray-700 hover:text-gray-900"
                    >
                      <Facebook className="h-4 w-4" />
                      Facebook
                    </a>
                  )}
                </div>
              )}
            </>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}

function sortMembers(list) {
  const nameOf = (member) => member.nombre || member.username || "";
  return [...list].sort((a, b) =>
    nameOf(a).localeCompare(nameOf(b), "es", { sensitivity: "base" })
  );
}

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

function pageLanguage(language) {
  return String(language || "").startsWith("en") ? "en" : "es";
}

export default function ChoirInfo({ choirId: propChoirId }) {
  const { t, i18n } = useTranslation();
  const lang = pageLanguage(i18n.language);
  const [activeTab, setActiveTab] = useState("about");
  const [choirInfo, setChoirInfo] = useState(null);
  const [copies, setCopies] = useState(null);
  const [members, setMembers] = useState([]);
  const [userRole, setUserRole] = useState("member");
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [choirId, setChoirId] = useState(propChoirId || null);
  const [saving, setSaving] = useState(false);
  const isEditingRef = useRef(false);
  isEditingRef.current = isEditing;

  const [openMember, setOpenMember] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newChoirData, setNewChoirData] = useState({
    name: "",
    founded: "",
    description: "",
    director_name: "",
    director_bio: "",
    rehearsal_day: "",
    rehearsal_time: "",
    rehearsal_location: "",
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
      const scope = await loadChoirScope(supabase, effectiveChoirId);

      if (!effectiveChoirId) {
        setMembers([]);
        setLoading(false);
        return;
      }

      const { data: people } = await supabase
        .from("users")
        .select(
          "id, nombre, username, image_url, cuerda, sobre_mi, instagram, facebook, role"
        )
        .eq("choir_id", effectiveChoirId);
      setMembers(
        sortMembers((people || []).filter((member) => member.role !== "admin"))
      );

      const { data: choir } = await supabase
        .from("choir_info")
        .select("*")
        .eq("choir_id", effectiveChoirId)
        .maybeSingle();

      if (choir) {
        const blocks = parseInfoBlocks(choir.rules);
        let equipoText = blocks.equipo;
        if (!equipoText) {
          const { data: boardData } = await supabase
            .from("choir_board")
            .select("name, position")
            .eq("choir_id", effectiveChoirId)
            .order("order_index");

          equipoText = (boardData || [])
            .map((m) => [m.name, m.position].filter(Boolean).join(" — "))
            .filter(Boolean)
            .join("\n");
        }
        setChoirInfo(choir);
        setCopies(
          resolveChoirCopy(choir, blocks.normas, equipoText, {
            coraxaliaDefaults: scope.isCoraxalia,
          })
        );
      } else {
        setChoirInfo(null);
        setCopies(null);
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
    if (userRole !== "admin" || !choirId || !choirInfo || !copies?.es || !copies?.en) return;
    setSaving(true);

    const spanish = copies?.es || {};
    const english = copies?.en || {};
    const { error } = await supabase
      .from("choir_info")
      .update({
        name: spanish.name,
        founded: spanish.founded,
        description: spanish.description || english.description,
        director_name: spanish.director_name || english.director_name,
        director_bio: spanish.director_bio || english.director_bio,
        rehearsal_day: spanish.rehearsal_day,
        rehearsal_time: spanish.rehearsal_time,
        rehearsal_location: spanish.rehearsal_location,
        rehearsal_address: spanish.rehearsal_address,
        rules: {
          normas: spanish.normas,
          equipo: spanish.equipo,
          i18n: copies,
        },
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
      const scope = await loadChoirScope(supabase, choirId);
      const copies = resolveChoirCopy(data, "", "", {
        coraxaliaDefaults: scope.isCoraxalia,
      });
      const { data: saved } = await supabase
        .from("choir_info")
        .update({
          rules: { normas: "", equipo: "", i18n: copies },
        })
        .eq("choir_id", choirId)
        .select()
        .maybeSingle();

      setShowCreateModal(false);
      setChoirInfo(saved || data);
      setCopies(copies);
    } else {
      console.error("Error creating choir info:", error);
    }
  };

  const view = copies?.[lang] || {};
  const setField = (key, value) => {
    setCopies((prev) => ({
      ...(prev || {}),
      [lang]: { ...(prev?.[lang] || {}), [key]: value },
    }));
  };

  if (loading) {
    return <p className="pt-8 pr-8 pb-8 text-center">{t("choirInfo.loading")}</p>;
  }

  if (!choirId) {
    return (
      <p className="pt-8 pr-8 pb-8 text-center text-gray-600">
        {t("choirInfo.noChoir")}
      </p>
    );
  }

  if (!choirInfo && userRole === "admin") {
    return (
      <div className="pt-6 pr-6 pb-6 text-center">
        <p className="mb-4 text-gray-700 text-sm sm:text-base">
          {t("choirInfo.missingTitle")}
        </p>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded btn-brand text-sm sm:text-base"
        >
          <PlusCircle size={18} /> {t("choirInfo.create")}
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
                {t("choirInfo.createTitle")}
              </DialogTitle>

              <div className="space-y-2">
                {Object.keys(newChoirData).map((key) => (
                  <div key={key}>
                    <label className="text-sm font-medium block mb-1">
                      {t(`choirInfo.fields.${key}`)}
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
                  {t("choirInfo.cancel")}
                </button>
                <button
                  onClick={handleConfirmCreate}
                  className="px-4 py-2 rounded btn-brand text-sm"
                >
                  {t("choirInfo.create")}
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
        {t("choirInfo.unavailable")}
      </p>
    );
  }

  const canEdit = userRole === "admin";

  return (
    <div className="min-h-screen bg-white text-gray-800 pt-3 pr-3 pb-3 sm:pt-4 sm:pr-4 sm:pb-4 md:pt-8 md:pr-8 md:pb-8">
      <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl sm:text-3xl font-bold text-center sm:text-left w-full sm:w-auto">
          {t("choirInfo.title")}
        </h2>

        {canEdit && activeTab !== "members" && (
          <button
            onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
            disabled={saving}
            className="btn-brand flex items-center gap-2 text-sm sm:text-base disabled:opacity-60"
          >
            {isEditing ? (
              <>
                <Save size={16} /> {saving ? t("choirInfo.saving") : t("choirInfo.save")}
              </>
            ) : (
              <>
                <Pencil size={16} /> {t("choirInfo.edit")}
              </>
            )}
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2 justify-center sm:justify-start">
        {[
          { value: "about", label: t("choirInfo.about") },
          { value: "members", label: t("choirInfo.members") },
          { value: "rules", label: t("choirInfo.rules") },
          { value: "board", label: t("choirInfo.board") },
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

      {activeTab === "members" && (
        <div className="space-y-4">
          {members.length === 0 ? (
            <p className="text-sm text-gray-600">{t("choirInfo.noMembers")}</p>
          ) : (
            <>
              <ChoirSemicircle
                members={members
                  .filter((member) => member.cuerda && VOICE_LABEL[member.cuerda])
                  .map((member) => ({
                    id: member.id,
                    name: memberName(member, t("choirInfo.memberFallback")),
                    cuerda: member.cuerda,
                  }))}
                mode="distribution"
                onSeatClick={(seat) => {
                  const found = members.find((member) => member.id === seat.id);
                  if (found) setOpenMember(found);
                }}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {members.map((member) => {
                const instagram = socialHref(member.instagram, "instagram.com");
                const facebook = socialHref(member.facebook, "facebook.com");
                return (
                  <article
                    key={member.id}
                    onClick={() => setOpenMember(member)}
                    className="flex gap-3 rounded-lg border border-gray-200 bg-white p-3 cursor-pointer hover:border-gray-300"
                  >
                    {member.image_url ? (
                      <img
                        src={member.image_url}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-full object-cover border border-gray-200"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-sm font-medium text-gray-500">
                        {memberName(member, t("choirInfo.memberFallback")).slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-gray-900 truncate">
                        {memberName(member, t("choirInfo.memberFallback"))}
                      </p>
                      {voiceLabel(member.cuerda, t) && (
                        <p className="text-xs text-gray-500">
                          {voiceLabel(member.cuerda, t)}
                        </p>
                      )}
                      {member.sobre_mi?.trim() && (
                        <p className="mt-1 text-xs text-gray-700 whitespace-pre-wrap line-clamp-3">
                          {member.sobre_mi}
                        </p>
                      )}
                      {(instagram || facebook) && (
                        <div className="mt-1.5 flex items-center gap-2">
                          {instagram && (
                            <a
                              href={instagram}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(event) => event.stopPropagation()}
                              className="text-gray-600 hover:text-gray-900"
                              aria-label={t("choirInfo.instagramOf", {
                                name: memberName(member, t("choirInfo.memberFallback")),
                              })}
                            >
                              <Instagram className="h-4 w-4" />
                            </a>
                          )}
                          {facebook && (
                            <a
                              href={facebook}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(event) => event.stopPropagation()}
                              className="text-gray-600 hover:text-gray-900"
                              aria-label={t("choirInfo.facebookOf", {
                                name: memberName(member, t("choirInfo.memberFallback")),
                              })}
                            >
                              <Facebook className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              </div>
            </>
          )}
          <MemberDialog
            member={openMember}
            onClose={() => setOpenMember(null)}
            t={t}
          />
        </div>
      )}

      {activeTab === "about" && (
        <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
          <div className="md:col-span-2 border p-3 sm:p-4 rounded">
            {isEditing && canEdit ? (
              <>
                <input
                  className="w-full font-semibold text-lg sm:text-xl mb-2 border-b"
                  value={view.name || ""}
                  onChange={(e) => setField("name", e.target.value)}
                />
                <input
                  className="w-full text-sm text-gray-500 border-b"
                  value={view.founded || ""}
                  onChange={(e) => setField("founded", e.target.value)}
                />
                <textarea
                  className="w-full mt-2 border rounded p-2 text-sm sm:text-base"
                  rows="4"
                  value={view.description || ""}
                  onChange={(e) => setField("description", e.target.value)}
                />
              </>
            ) : (
              <>
                <h3 className="text-lg sm:text-xl font-semibold">
                  {view.name}
                </h3>
                <p className="text-sm text-gray-500">
                  {t("choirInfo.founded", { year: view.founded })}
                </p>
                <p className="mt-2 text-sm sm:text-base whitespace-pre-wrap">
                  {view.description}
                </p>
              </>
            )}
          </div>

          <div className="border p-3 sm:p-4 rounded">
            <h4 className="text-lg font-semibold mb-2">{t("choirInfo.director")}</h4>
            <div className="w-full text-sm sm:text-base">
              {isEditing && canEdit ? (
                <>
                  <input
                    className="font-medium border-b w-full"
                    value={view.director_name || ""}
                    onChange={(e) => setField("director_name", e.target.value)}
                  />
                  <textarea
                    className="text-sm text-gray-600 mt-2 border rounded p-2 w-full"
                    rows="3"
                    value={view.director_bio || ""}
                    onChange={(e) => setField("director_bio", e.target.value)}
                  />
                </>
              ) : (
                <>
                  <p className="font-medium">{view.director_name}</p>
                  <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
                    {view.director_bio}
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="border p-3 sm:p-4 rounded text-sm sm:text-base">
            <h4 className="text-lg font-semibold mb-2">{t("choirInfo.rehearsals")}</h4>
            {isEditing && canEdit ? (
              <>
                <input
                  className="border-b w-full mb-2"
                  placeholder={t("choirInfo.days")}
                  value={view.rehearsal_day || ""}
                  onChange={(e) => setField("rehearsal_day", e.target.value)}
                />
                <input
                  className="border-b w-full mb-2"
                  placeholder={t("choirInfo.time")}
                  value={view.rehearsal_time || ""}
                  onChange={(e) => setField("rehearsal_time", e.target.value)}
                />
                <input
                  className="border-b w-full mb-2"
                  placeholder={t("choirInfo.place")}
                  value={view.rehearsal_location || ""}
                  onChange={(e) => setField("rehearsal_location", e.target.value)}
                />
                <textarea
                  className="border rounded p-2 w-full"
                  rows="2"
                  placeholder={t("choirInfo.address")}
                  value={view.rehearsal_address || ""}
                  onChange={(e) => setField("rehearsal_address", e.target.value)}
                />
              </>
            ) : (
              <>
                <p>
                  <span className="font-medium">{t("choirInfo.schedule")}</span>{" "}
                  {view.rehearsal_day}, {view.rehearsal_time}
                </p>
                <p>
                  <span className="font-medium">{t("choirInfo.location")}</span>{" "}
                  {view.rehearsal_location}
                </p>
                {view.rehearsal_address ? (
                  <p className="text-sm text-gray-600">{view.rehearsal_address}</p>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === "rules" && (
        <div className="border p-3 sm:p-4 rounded text-sm sm:text-base">
          <h3 className="text-xl font-semibold mb-3">{t("choirInfo.rulesTitle")}</h3>
          {isEditing && canEdit ? (
            <textarea
              className="border rounded p-3 w-full min-h-[280px] leading-relaxed"
              placeholder={t("choirInfo.rulesPlaceholder")}
              value={view.normas || ""}
              onChange={(e) => setField("normas", e.target.value)}
            />
          ) : view.normas ? (
            <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
              {view.normas}
            </div>
          ) : (
            <p className="text-gray-500">{t("choirInfo.noRules")}</p>
          )}
        </div>
      )}

      {activeTab === "board" && (
        <div className="border p-3 sm:p-4 rounded text-sm sm:text-base">
          <h3 className="text-xl font-semibold mb-3">{t("choirInfo.boardTitle")}</h3>
          {isEditing && canEdit ? (
            <textarea
              className="border rounded p-3 w-full min-h-[280px] leading-relaxed"
              placeholder={t("choirInfo.boardPlaceholder")}
              value={view.equipo || ""}
              onChange={(e) => setField("equipo", e.target.value)}
            />
          ) : view.equipo ? (
            <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
              {view.equipo}
            </div>
          ) : (
            <p className="text-gray-500">{t("choirInfo.noBoard")}</p>
          )}
        </div>
      )}
    </div>
  );
}
