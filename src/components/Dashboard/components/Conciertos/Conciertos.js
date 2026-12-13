import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useSupabaseClient, useUser } from "@supabase/auth-helpers-react";
import {
  Calendar,
  MapPin,
  Music,
  Users,
  XCircle,
  PlusCircle,
} from "lucide-react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import {
  events as scheduleEvents,
  isCurrentOrUpcoming,
  isTrialPiece,
  isWomenOnlyPiece,
} from "../../../../data/coraxaliaSchedule";
import { rememberOwnAlert } from "../../../../utils/choirAlerts";
import {
  CORAXALIA_ROSTER,
  buildAttendanceSeating,
} from "../../../../data/coraxaliaMembers";
import ScoreLink from "../ScoreLink";
import ChoirSemicircle from "../ChoirSemicircle";
import { DATA_REFRESH_EVENT } from "../../../../utils/offlineData";

const scheduleAsConcerts = () =>
  scheduleEvents.map((evt) => ({
    id: evt.id,
    title: evt.title,
    description: evt.description || "",
    venue: evt.venue,
    address: evt.address,
    date: evt.date,
    created_at: evt.date,
    repertoire: JSON.stringify(evt.repertoire || []),
    is_cancelled: false,
    fromSchedule: true,
    churchNote: evt.churchNote || "",
    churchSongs: evt.churchSongs || [],
    womenOnly: evt.womenOnly || [],
    tryPieces: evt.tryPieces || [],
    repertoireNote: evt.repertoireNote || "",
  }));

function withScheduleDetails(concert) {
  const evt = scheduleEvents.find((item) => sameConcertTitleDate(item, concert));
  if (!evt) return concert;
  const repertoire =
    Array.isArray(evt.repertoire) && evt.repertoire.length
      ? JSON.stringify(evt.repertoire)
      : concert.repertoire;
  return {
    ...concert,
    date: evt.date || concert.date,
    description: evt.description || concert.description,
    repertoire,
    womenOnly: evt.womenOnly || [],
    tryPieces: evt.tryPieces || [],
    repertoireNote: evt.repertoireNote || "",
  };
}

function withChurchSongs(concert) {
  const evt = scheduleEvents.find((item) => sameConcertTitleDate(item, concert));
  if (!evt?.churchSongs?.length) return concert;
  return {
    ...concert,
    churchNote: evt.churchNote || "",
    churchSongs: evt.churchSongs,
  };
}

const isUuid = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(id || "")
  );

const rsvpStorageKey = (userId) => `coraxalia_rsvp_${userId}`;

function readLocalRsvp(userId) {
  if (!userId) return {};
  try {
    return JSON.parse(localStorage.getItem(rsvpStorageKey(userId)) || "{}");
  } catch {
    return {};
  }
}

function writeLocalRsvp(userId, concertId, attending) {
  if (!userId) return;
  const next = { ...readLocalRsvp(userId), [concertId]: attending };
  localStorage.setItem(rsvpStorageKey(userId), JSON.stringify(next));
}

function displayMemberName(m) {
  return m.nombre || m.username || m.email || "Miembro";
}

function sameConcertTitleDate(a, b) {
  if (!a?.title || !b?.title) return false;
  if (a.title.trim() !== b.title.trim()) return false;
  if (!a.date || !b.date) return true;
  return (
    new Date(a.date).toDateString() === new Date(b.date).toDateString()
  );
}

export default function Conciertos() {
  const supabase = useSupabaseClient();
  const user = useUser();

  const [concerts, setConcerts] = useState([]);
  const [myAttendance, setMyAttendance] = useState({});
  /** concertId -> { userId: boolean } */
  const [rsvpByConcert, setRsvpByConcert] = useState({});
  const [choirMembers, setChoirMembers] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAttendeesFor, setShowAttendeesFor] = useState(null);
  const [userChoirId, setUserChoirId] = useState(null);

  const [newConcert, setNewConcert] = useState({
    title: "",
    description: "",
    venue: "",
    address: "",
    repertoire: "",
  });
  const [showForm, setShowForm] = useState(false);

  const [isSmallScreen, setIsSmallScreen] = useState(
    typeof window !== "undefined"
      ? window.matchMedia("(max-width:640px)").matches
      : false
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width:640px)");
    const handler = (ev) => setIsSmallScreen(ev.matches);
    mq.addEventListener?.("change", handler) || mq.addListener(handler);
    return () =>
      mq.removeEventListener?.("change", handler) || mq.removeListener(handler);
  }, []);

  const fetchUserData = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("users")
      .select("choir_id, role")
      .eq("id", user.id)
      .single();

    if (!error && data) {
      setUserChoirId(data.choir_id);
      setIsAdmin(data.role === "admin");
    }
  }, [supabase, user]);

  const syncScheduleConcerts = useCallback(
    async (choirId) => {
      if (!choirId) return;

      const { data: existing } = await supabase
        .from("concerts")
        .select("id, title, date, description, repertoire")
        .eq("choir_id", choirId);

      for (const evt of scheduleEvents) {
        const already = (existing || []).find((c) =>
          sameConcertTitleDate(c, evt)
        );
        const nextRep = JSON.stringify(evt.repertoire || []);
        if (already) {
          const patch = {};
          if ((evt.repertoire || []).length && (already.repertoire || "[]") !== nextRep) {
            patch.repertoire = nextRep;
          }
          if (
            evt.date &&
            new Date(already.date).getTime() !== new Date(evt.date).getTime()
          ) {
            patch.date = evt.date;
          }
          if ((evt.description || "") !== (already.description || "")) {
            patch.description = evt.description || "";
          }
          if (Object.keys(patch).length) {
            await supabase.from("concerts").update(patch).eq("id", already.id);
          }
          continue;
        }

        // Admin can always insert; members need the new concerts insert policy
        await supabase.from("concerts").insert([
          {
            choir_id: choirId,
            title: evt.title,
            description: evt.description || "",
            venue: evt.venue,
            address: evt.address,
            date: evt.date,
            repertoire: JSON.stringify(evt.repertoire || []),
            is_cancelled: false,
          },
        ]);
      }
    },
    [supabase]
  );

  const fetchChoirMembers = useCallback(async () => {
    if (!userChoirId) return;

    const { ensureChoirSeatAssignments } = await import(
      "../../../../utils/rosterSeats"
    );
    await ensureChoirSeatAssignments(supabase, userChoirId);

    const { data } = await supabase
      .from("users")
      .select("id, nombre, username, email, cuerda, roster_seat_id")
      .eq("choir_id", userChoirId);

    setChoirMembers(
      (data || []).map((m) => ({
        id: m.id,
        name: displayMemberName(m),
        cuerda: m.cuerda,
        roster_seat_id: m.roster_seat_id,
      }))
    );
  }, [supabase, userChoirId]);

  const fetchConcerts = useCallback(async () => {
    if (!userChoirId) return;

    await syncScheduleConcerts(userChoirId);

    const { data, error } = await supabase
      .from("concerts")
      .select("*")
      .eq("choir_id", userChoirId)
      .order("date", { ascending: true });

    if (error) console.error("Error fetching concerts:", error);

    if (!error && data?.length) {
      setConcerts(data.map((concert) => withChurchSongs(withScheduleDetails(concert))));
    } else {
      setConcerts(scheduleAsConcerts());
    }
  }, [supabase, userChoirId, syncScheduleConcerts]);

  /** Resolve schedule/local id → real concerts.id so RSVPs are shared in DB */
  const resolveDbConcertId = useCallback(
    async (concertId) => {
      if (isUuid(concertId)) return concertId;
      if (!userChoirId) return null;

      const scheduleEvt =
        scheduleEvents.find((e) => e.id === concertId) ||
        concerts.find((c) => c.id === concertId);

      const { data: existing } = await supabase
        .from("concerts")
        .select("id, title, date")
        .eq("choir_id", userChoirId);

      const match = (existing || []).find((c) =>
        sameConcertTitleDate(c, scheduleEvt || {})
      );
      if (match) return match.id;

      const evt = scheduleEvents.find((e) => e.id === concertId);
      if (!evt) return null;

      const { data: created } = await supabase
        .from("concerts")
        .insert([
          {
            choir_id: userChoirId,
            title: evt.title,
            description: evt.description || "",
            venue: evt.venue,
            address: evt.address,
            date: evt.date,
            repertoire: JSON.stringify(evt.repertoire || []),
            is_cancelled: false,
          },
        ])
        .select("id")
        .single();

      return created?.id || null;
    },
    [supabase, userChoirId, concerts]
  );

  const fetchAllRsvps = useCallback(
    async (concertList) => {
      if (!user) return;

      const local = readLocalRsvp(user.id);
      const mine = {};
      const byConcert = {};
      (concertList || []).forEach((c) => {
        byConcert[c.id] = {};
      });

      const uuidIds = (concertList || [])
        .map((c) => c.id)
        .filter((id) => isUuid(id));

      // Push any local-only answers into shared concert_attendance
      for (const [key, attending] of Object.entries(local)) {
        if (typeof attending !== "boolean") continue;
        let uuid = isUuid(key) ? key : null;
        if (!uuid) {
          const evt = scheduleEvents.find((e) => e.id === key);
          const match = (concertList || []).find(
            (c) => isUuid(c.id) && evt && sameConcertTitleDate(c, evt)
          );
          uuid = match?.id || null;
        }
        if (!uuid) continue;
        await supabase.from("concert_attendance").upsert(
          [
            {
              concert_id: uuid,
              user_id: user.id,
              attending,
              responded_at: new Date().toISOString(),
            },
          ],
          { onConflict: "concert_id,user_id" }
        );
      }

      if (uuidIds.length) {
        const { data, error } = await supabase
          .from("concert_attendance")
          .select("concert_id, user_id, attending")
          .in("concert_id", uuidIds);

        if (!error && data) {
          data.forEach((row) => {
            byConcert[row.concert_id] = {
              ...(byConcert[row.concert_id] || {}),
              [row.user_id]: row.attending,
            };
            if (row.user_id === user.id) {
              mine[row.concert_id] = row.attending;
            }
          });
        }
      }

      // Keep schedule-key aliases for myAttendance if UI still has schedule ids
      (concertList || []).forEach((c) => {
        const scheduleMatch = scheduleEvents.find((e) =>
          sameConcertTitleDate(c, e)
        );
        if (scheduleMatch && mine[c.id] !== undefined) {
          mine[scheduleMatch.id] = mine[c.id];
        }
        if (scheduleMatch && local[scheduleMatch.id] !== undefined && mine[c.id] === undefined) {
          mine[c.id] = local[scheduleMatch.id];
          byConcert[c.id] = {
            ...(byConcert[c.id] || {}),
            [user.id]: local[scheduleMatch.id],
          };
        }
      });

      setMyAttendance(mine);
      setRsvpByConcert(byConcert);
    },
    [supabase, user]
  );

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  useEffect(() => {
    const onRefresh = () => {
      fetchUserData();
      if (!userChoirId) return;
      fetchChoirMembers();
      fetchConcerts();
    };
    window.addEventListener(DATA_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(DATA_REFRESH_EVENT, onRefresh);
  }, [fetchUserData, fetchChoirMembers, fetchConcerts, userChoirId]);

  useEffect(() => {
    if (!userChoirId) return;
    (async () => {
      await fetchChoirMembers();
      await fetchConcerts();
    })();
  }, [userChoirId, fetchChoirMembers, fetchConcerts]);

  useEffect(() => {
    if (concerts.length) {
      fetchAllRsvps(concerts);
    }
  }, [concerts, fetchAllRsvps]);

  const handleAttendance = async (concertId, attending) => {
    if (!user) {
      Swal.fire({
        icon: "info",
        title: "Inicia sesión",
        text: "Debes iniciar sesión para confirmar asistencia.",
      });
      return;
    }

    writeLocalRsvp(user.id, concertId, attending);
    window.dispatchEvent(new Event("attendance-updated"));

    const dbId = await resolveDbConcertId(concertId);
    const key = dbId || concertId;

    setMyAttendance((prev) => ({
      ...prev,
      [concertId]: attending,
      ...(dbId ? { [dbId]: attending } : {}),
    }));
    setRsvpByConcert((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        [user.id]: attending,
      },
      ...(dbId && dbId !== concertId
        ? {
            [concertId]: {
              ...(prev[concertId] || {}),
              [user.id]: attending,
            },
          }
        : {}),
    }));

    if (!dbId) {
      Swal.fire({
        icon: "warning",
        title: "Aún no se puede compartir",
        text: "Abre Conciertos una vez como admin para publicar los eventos. Tu respuesta quedó guardada en este dispositivo.",
      });
      return;
    }

    const { error } = await supabase.from("concert_attendance").upsert(
      [
        {
          concert_id: dbId,
          user_id: user.id,
          attending,
          responded_at: new Date().toISOString(),
        },
      ],
      { onConflict: "concert_id,user_id" }
    );

    if (error) {
      console.error("Error saving attendance:", error);
      Swal.fire({
        icon: "error",
        title: "No se pudo guardar",
        text: error.message,
      });
      return;
    }

    // Refresh list so schedule ids become DB uuids for everyone
    if (dbId !== concertId) {
      await fetchConcerts();
    }
  };

  const cancelConcert = async (concertId) => {
    if (!isUuid(concertId)) return;
    await supabase
      .from("concerts")
      .update({ is_cancelled: true })
      .eq("id", concertId);
    fetchConcerts();
  };

  const createConcert = async (e) => {
    e.preventDefault();
    if (!userChoirId) return;

    const repertoireArray = newConcert.repertoire
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);

    const { error } = await supabase.from("concerts").insert([
      {
        title: newConcert.title,
        description: newConcert.description,
        venue: newConcert.venue,
        address: newConcert.address,
        repertoire: JSON.stringify(repertoireArray),
        is_cancelled: false,
        choir_id: userChoirId,
      },
    ]);

    if (!error) {
      rememberOwnAlert("concerts", newConcert.title);
      setNewConcert({
        title: "",
        description: "",
        venue: "",
        address: "",
        repertoire: "",
      });
      setShowForm(false);
      fetchConcerts();
    } else {
      console.error("Error creating concert:", error);
    }
  };

  const escapeHtml = (unsafe) =>
    String(unsafe || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const handleToggleAttendees = async (concertId) => {
    if (isSmallScreen) {
      const map = rsvpByConcert[concertId] || {};
      const yesIds = Object.keys(map).filter((uid) => map[uid] === true);
      const yesMembers = choirMembers.filter((m) => yesIds.includes(m.id));
      const html = yesMembers.length
        ? `<ul class="text-left space-y-1">${yesMembers
            .map((m) => `<li>• ${escapeHtml(m.name)}</li>`)
            .join("")}</ul>`
        : `<div class='text-center text-gray-600'>Nadie ha confirmado aún.</div>`;

      Swal.fire({
        title: "Lista de asistentes",
        html,
        width: 420,
        showConfirmButton: false,
        showCloseButton: true,
      });
      return;
    }
    setShowAttendeesFor((prev) => (prev === concertId ? null : concertId));
  };

  return (
    <div className="flex-1 space-y-6 pt-6 pr-4 pb-4 md:pr-8 md:pb-8">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold">Conciertos</h2>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="btn-brand flex items-center"
          >
            <PlusCircle className="mr-2 h-5 w-5" />
            Nuevo
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={createConcert}
          className="space-y-3 border rounded-xl p-4 bg-white"
        >
          <input
            type="text"
            placeholder="Título"
            value={newConcert.title}
            onChange={(e) =>
              setNewConcert({ ...newConcert, title: e.target.value })
            }
            required
            className="w-full border rounded px-3 py-2"
          />
          <textarea
            placeholder="Descripción"
            value={newConcert.description}
            onChange={(e) =>
              setNewConcert({ ...newConcert, description: e.target.value })
            }
            className="w-full border rounded px-3 py-2"
          />
          <input
            type="text"
            placeholder="Lugar"
            value={newConcert.venue}
            onChange={(e) =>
              setNewConcert({ ...newConcert, venue: e.target.value })
            }
            className="w-full border rounded px-3 py-2"
          />
          <input
            type="text"
            placeholder="Dirección"
            value={newConcert.address}
            onChange={(e) =>
              setNewConcert({ ...newConcert, address: e.target.value })
            }
            className="w-full border rounded px-3 py-2"
          />
          <input
            type="text"
            placeholder="Repertorio (separa con comas)"
            value={newConcert.repertoire}
            onChange={(e) =>
              setNewConcert({ ...newConcert, repertoire: e.target.value })
            }
            className="w-full border rounded px-3 py-2"
          />
          <button type="submit" className="btn-brand">
            Guardar concierto
          </button>
        </form>
      )}

      {concerts
          .filter(
            (c) => !c.is_cancelled && isCurrentOrUpcoming(c.date)
          )
          .map((concert) => {
            const eventRsvp = rsvpByConcert[concert.id] || {};
            const { members: seatingMembers, attendanceByUserId: seatAttendance } =
              buildAttendanceSeating(
                CORAXALIA_ROSTER,
                choirMembers,
                eventRsvp
              );
            const yesCount = Object.values(eventRsvp).filter(
              (v) => v === true
            ).length;
            const yesNames = choirMembers
              .filter((m) => eventRsvp[m.id] === true)
              .map((m) => m.name);

            return (
              <div
                key={concert.id}
                className="border rounded-xl p-6 bg-white dark:bg-gray-800 space-y-5"
              >
                <header>
                  <h3 className="text-xl font-semibold">{concert.title}</h3>
                  <p className="text-gray-600">{concert.description}</p>
                </header>

                <div
                  className={`grid gap-4 md:items-start ${
                    !isAdmin ? "md:grid-cols-2" : ""
                  }`}
                >
                  {/* Details + summary */}
                  <div className="space-y-4">
                    <div className="flex items-center">
                      <Calendar className="mr-2 shrink-0" />
                      {new Date(
                        concert.date || concert.created_at
                      ).toLocaleString("es-ES", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="mr-2 shrink-0" />
                      <div>
                        <div>{concert.venue}</div>
                        <div className="text-gray-500">{concert.address}</div>
                      </div>
                    </div>
                    {concert.repertoire && (
                      <div className="flex items-start">
                        <Music className="mr-2 mt-1 shrink-0" />
                        <div>
                          <strong>Repertorio:</strong>
                          {concert.repertoireNote && (
                            <p className="text-xs text-gray-500 mt-1">
                              {concert.repertoireNote}
                            </p>
                          )}
                          <ul className="space-y-1 text-sm">
                            {(() => {
                              try {
                                return JSON.parse(concert.repertoire).map(
                                  (p, i) => (
                                    <li
                                      key={i}
                                      className="flex items-center gap-1"
                                    >
                                      <span>•</span>
                                      <ScoreLink title={p} />
                                      {isTrialPiece(concert, p) && (
                                        <span className="text-xs text-gray-500">*</span>
                                      )}
                                      {isWomenOnlyPiece(concert, p) && (
                                        <span className="text-xs text-gray-500">
                                          solo mujeres
                                        </span>
                                      )}
                                    </li>
                                  )
                                );
                              } catch {
                                return null;
                              }
                            })()}
                          </ul>
                        </div>
                      </div>
                    )}
                    {concert.churchSongs?.length > 0 && (
                      <div className="text-sm text-gray-700">
                        <p>{concert.churchNote}</p>
                        <ul className="mt-1 space-y-1">
                          {concert.churchSongs.map((song) => (
                            <li key={song.title} className="flex flex-wrap items-center gap-x-2">
                              <span>• {song.title}</span>
                              {song.youtube && (
                                <a
                                  href={song.youtube}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline underline-offset-2 text-primary-700 hover:opacity-80"
                                >
                                  cómo suena
                                </a>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <Users className="h-4 w-4" />
                      <span>
                        Confirman asistencia: <strong>{yesCount}</strong>
                      </span>
                    </div>
                    {yesNames.length > 0 && (
                      <p className="text-sm text-gray-600">
                        {yesNames.join(", ")}
                      </p>
                    )}

                    {isAdmin && (
                      <div className="space-y-3 pt-1">
                        <button
                          type="button"
                          onClick={() => cancelConcert(concert.id)}
                          className="btn-brand flex items-center justify-center"
                          disabled={!isUuid(concert.id)}
                        >
                          <XCircle className="mr-2" />
                          Cancelar concierto
                        </button>
                        <button
                          type="button"
                          className="flex items-center text-sm text-gray-700"
                          onClick={() => handleToggleAttendees(concert.id)}
                        >
                          <Users className="mr-2 h-4 w-4" />
                          Ver lista de asistentes
                        </button>
                        {!isSmallScreen &&
                          showAttendeesFor === concert.id && (
                            <div className="mt-2 border rounded bg-gray-50 p-4">
                              <h4 className="font-semibold mb-2">
                                Lista de asistentes
                              </h4>
                              {yesNames.length === 0 ? (
                                <p className="text-sm text-gray-500">
                                  Nadie ha confirmado aún.
                                </p>
                              ) : (
                                <ul className="text-sm space-y-1">
                                  {yesNames.map((name) => (
                                    <li key={name}>• {name}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                      </div>
                    )}
                  </div>

                  {/* Member-only RSVP */}
                  {!isAdmin && (
                    <div className="bg-gray-100 p-4 rounded-xl self-start max-w-sm md:justify-self-end w-full">
                      <h4 className="font-semibold mb-2 text-sm">
                        ¿Puedes asistir?
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleAttendance(concert.id, true)}
                          className={`px-4 py-2 rounded font-medium ${
                            myAttendance[concert.id] === true
                              ? "btn-brand"
                              : "btn-brand-outline"
                          }`}
                        >
                          Sí
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAttendance(concert.id, false)}
                          className={`px-4 py-2 rounded font-medium ${
                            myAttendance[concert.id] === false
                              ? "btn-accent"
                              : "btn-accent-outline"
                          }`}
                        >
                          No
                        </button>
                      </div>
                      {myAttendance[concert.id] === true && (
                        <p className="mt-2 text-sm font-semibold text-emerald-700">
                          Estado: Voy
                        </p>
                      )}
                      {myAttendance[concert.id] === false && (
                        <p className="mt-2 text-sm font-semibold text-rose-700">
                          Estado: No voy
                        </p>
                      )}
                      {myAttendance[concert.id] !== true &&
                        myAttendance[concert.id] !== false && (
                          <p className="mt-2 text-sm text-gray-500">
                            Aún no has respondido
                          </p>
                        )}
                    </div>
                  )}
                </div>

                {/* Semicircle attendance */}
                <div className="rounded-xl border border-gray-200 bg-slate-50/60 px-2 py-1.5 md:px-3 md:py-2">
                  <h4 className="mb-1 text-sm font-semibold text-gray-900">
                    Asistencia del coro
                  </h4>
                  <ChoirSemicircle
                    members={seatingMembers}
                    attendanceByUserId={seatAttendance}
                    mode="attendance"
                    compact
                  />
                </div>
              </div>
            );
          })}
    </div>
  );
}
