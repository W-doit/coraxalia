import React, { useEffect, useMemo, useState } from "react";
import { Cake, CalendarDays, MapPin, Music, Users as UsersIcon } from "lucide-react";
import {
  isTrialPiece,
  isWomenOnlyPiece,
} from "../../../../data/coraxaliaSchedule";
import { loadChoirScope } from "../../../../utils/choirScope";
import { fetchChoirProgramme } from "../../../../utils/choirProgramme";
import { supabase } from "../../../../supabase/client";
import { DATA_REFRESH_EVENT } from "../../../../utils/offlineData";
import ScoreLink from "../ScoreLink";
import ScoreTitle from "../ScoreTitle";
import { uploadedScoreUrl } from "../../../../data/scores";
import { listPieces } from "../../../../utils/repertoireStore";

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseBirthDate(value) {
  if (!value) return null;
  // date columns come as YYYY-MM-DD
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function nextBirthdayOccurrence(fechaNacimiento, from = new Date()) {
  const birth = parseBirthDate(fechaNacimiento);
  if (!birth) return null;
  const today = startOfDay(from);
  let next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
  if (next < today) {
    next = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
  }
  return next;
}

function daysUntil(date, from = new Date()) {
  const ms = startOfDay(date) - startOfDay(from);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

function displayName(member) {
  return member.nombre || member.username || member.email || "Miembro";
}

export default function Inicio() {
  const [programme, setProgramme] = useState(() => ({
    rehearsals: [],
    events: [],
    upcoming: [],
  }));
  const [choirName, setChoirName] = useState("");
  const soonRehearsal = programme.rehearsals[0] || null;
  const soonEvent = programme.events[0] || null;
  const upcoming = programme.upcoming;
  const visibleRehearsals = programme.rehearsals;
  const visibleEvents = programme.events;
  const [members, setMembers] = useState([]);
  const [scorePieces, setScorePieces] = useState([]);
  const [loadingBirthdays, setLoadingBirthdays] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoadingBirthdays(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user || cancelled) {
        if (!cancelled) setLoadingBirthdays(false);
        return;
      }

      const { data: me } = await supabase
        .from("users")
        .select("choir_id")
        .eq("id", user.id)
        .maybeSingle();

      if (!me?.choir_id || cancelled) {
        if (!cancelled) {
          setMembers([]);
          setLoadingBirthdays(false);
        }
        return;
      }

      const { data } = await supabase
        .from("users")
        .select("id, nombre, username, email, fecha_nacimiento")
        .eq("choir_id", me.choir_id);

      const scope = await loadChoirScope(supabase, me.choir_id);
      if (!cancelled) setChoirName(scope.name || "");
      const merged = await fetchChoirProgramme(me.choir_id);
      const { pieces } = await listPieces(me.choir_id);
      if (!cancelled) {
        setScorePieces(pieces || []);
        setProgramme({
          rehearsals: merged.rehearsals,
          events: merged.events,
          upcoming: [...merged.rehearsals, ...merged.events].sort(
            (a, b) => new Date(a.date) - new Date(b.date)
          ),
        });
      }

      if (!cancelled) {
        setMembers(data || []);
        setLoadingBirthdays(false);
      }
    };

    load();
    const onRefresh = () => load();
    window.addEventListener(DATA_REFRESH_EVENT, onRefresh);
    return () => {
      cancelled = true;
      window.removeEventListener(DATA_REFRESH_EVENT, onRefresh);
    };
  }, []);

  const upcomingBirthdays = useMemo(() => {
    const now = new Date();
    return members
      .filter((member) => member.fecha_nacimiento)
      .map((member) => {
        const next = nextBirthdayOccurrence(member.fecha_nacimiento, now);
        if (!next) return null;
        const days = daysUntil(next, now);
        return {
          id: member.id,
          name: displayName(member),
          next,
          days,
          isToday: days === 0,
        };
      })
      .filter(Boolean)
      .filter((b) => b.days <= 60)
      .sort((a, b) => a.days - b.days)
      .slice(0, 8);
  }, [members]);

  const memberCount = members.length;

  const formatWhen = (item) => {
    if (item.whenLabel) return item.whenLabel;
    const withTime = item.hasTime !== false && Boolean(item.date);
    const opts = {
      weekday: "long",
      day: "numeric",
      month: "long",
      ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    };
    return new Date(item.date).toLocaleString("es-ES", opts);
  };

  const formatBirthday = (date) =>
    date.toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

  const timeDifference = (date) => {
    if (!date) return "";
    const diff = new Date(date) - new Date();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return "Pasado";
    if (days === 0) return "Hoy";
    return `En ${days} día${days > 1 ? "s" : ""}`;
  };

  return (
    <div className="flex-1 pt-6 pr-4 pb-4 md:pr-8 md:pb-8 bg-white text-gray-800">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-3xl font-bold">
          {choirName ? `Bienvenido a ${choirName}` : "Bienvenido"}
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <div className="p-4 border rounded-lg bg-primary-50 border-primary-100">
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium text-sm text-primary-900">
              Próximo ensayo
            </span>
            <CalendarDays className="h-5 w-5 text-primary-600" />
          </div>
          {soonRehearsal ? (
            <>
              <div className="text-lg font-bold text-primary-950">
                {soonRehearsal.title}
              </div>
              <p className="text-sm text-primary-900 mt-1">
                {formatWhen(soonRehearsal)}
              </p>
              <p className="text-xs text-primary-800 mt-1 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {soonRehearsal.location}
              </p>
            </>
          ) : (
            <p className="text-sm text-primary-900">No hay ensayos próximos.</p>
          )}
        </div>

        <div className="p-4 border rounded-lg bg-amber-50 border-amber-100">
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium text-sm text-amber-900">
              Próximo evento
            </span>
            <Music className="h-5 w-5 text-amber-700" />
          </div>
          {soonEvent ? (
            <>
              <div className="text-lg font-bold text-amber-950">
                {soonEvent.title}
              </div>
              <p className="text-sm text-amber-900 mt-1">
                {formatWhen(soonEvent)}
              </p>
              <p className="text-xs text-amber-800 mt-1 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {soonEvent.venue}
                {soonEvent.address ? ` · ${soonEvent.address}` : ""}
              </p>
              {soonEvent.description && (
                <p className="text-xs text-amber-800 mt-1">{soonEvent.description}</p>
              )}
            </>
          ) : (
            <p className="text-sm text-amber-900">No hay eventos próximos.</p>
          )}
        </div>

        <div className="p-4 border rounded-lg bg-gray-50">
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium text-sm">Miembros activos</span>
            <UsersIcon className="h-5 w-5 text-gray-500" />
          </div>
          <div className="text-2xl font-bold">{memberCount}</div>
          <p className="text-xs text-gray-600">Temporada de Navidad</p>
        </div>
      </div>

      <div className="mb-6 p-4 border rounded-lg bg-rose-50 border-rose-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Cake className="h-5 w-5 text-rose-600" />
            <h3 className="text-lg font-semibold text-rose-950">
              Cumpleaños
            </h3>
          </div>
          <span className="text-xs text-rose-700">Próximos 60 días</span>
        </div>

        {loadingBirthdays ? (
          <p className="text-sm text-rose-800">Cargando cumpleaños…</p>
        ) : upcomingBirthdays.length === 0 ? (
          <p className="text-sm text-rose-800">
            No hay cumpleaños próximos. Asegura que los miembros tengan fecha de
            nacimiento en su perfil.
          </p>
        ) : (
          <div className="space-y-2">
            {upcomingBirthdays.map((b) => (
              <div
                key={b.id}
                className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${
                  b.isToday
                    ? "border-rose-300 bg-white shadow-sm"
                    : "border-rose-100 bg-white/70"
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-rose-950">
                    {b.isToday ? "🎉 " : ""}
                    {b.name}
                  </p>
                  <p className="text-xs text-rose-800">
                    {formatBirthday(b.next)}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    b.isToday ? "text-rose-700" : "text-rose-600"
                  }`}
                >
                  {b.isToday
                    ? "Hoy"
                    : `En ${b.days} día${b.days > 1 ? "s" : ""}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 mb-6">
        {/* Rehearsals */}
        <div className="p-4 border rounded-lg bg-white border-primary-100">
          <div className="flex items-center gap-2 mb-4">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-primary-500" />
            <h3 className="text-lg font-semibold text-primary-950">Ensayos</h3>
          </div>
          <div className="space-y-4">
            {visibleRehearsals.length === 0 && (
              <p className="text-sm text-primary-800">No hay ensayos próximos.</p>
            )}
            {visibleRehearsals.map((reh) => (
              <div
                key={reh.id}
                className="rounded-lg border border-primary-100 bg-primary-50/60 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">
                      Ensayo
                    </p>
                    <h4 className="font-medium text-primary-950">{reh.title}</h4>
                    <p className="text-sm text-primary-900 mt-1">
                      {formatWhen(reh)}
                    </p>
                    <p className="text-xs text-primary-800 mt-1">
                      Lugar: {reh.location}
                    </p>
                    {reh.notes && (
                      <p className="text-xs text-primary-700 mt-1">{reh.notes}</p>
                    )}
                    {!reh.notes && reh.description && (
                      <p className="text-xs text-primary-700 mt-1">{reh.description}</p>
                    )}
                  </div>
                  <span className="text-xs text-primary-600 whitespace-nowrap">
                    {timeDifference(reh.date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Events */}
        <div className="p-4 border rounded-lg bg-white border-amber-100">
          <div className="flex items-center gap-2 mb-4">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
            <h3 className="text-lg font-semibold text-amber-950">Eventos</h3>
          </div>
          <div className="space-y-4">
            {visibleEvents.length === 0 && (
              <p className="text-sm text-amber-800">No hay eventos próximos.</p>
            )}
            {visibleEvents.map((evt) => (
              <div
                key={evt.id}
                className="rounded-lg border border-amber-100 bg-amber-50/60 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                      Evento
                    </p>
                    <h4 className="font-medium text-amber-950">{evt.title}</h4>
                    <p className="text-sm text-amber-900 mt-1">
                      {formatWhen(evt)}
                    </p>
                    <p className="text-xs text-amber-800 mt-1">
                      {evt.venue}
                      {evt.address ? ` · ${evt.address}` : ""}
                    </p>
                    {evt.description && (
                      <p className="text-xs text-amber-700 mt-1">
                        {evt.description}
                      </p>
                    )}
                    {evt.repertoire?.length > 0 && (
                      <>
                        {evt.repertoireNote && (
                          <p className="mt-2 text-xs text-amber-800">{evt.repertoireNote}</p>
                        )}
                        <ul className="mt-2 space-y-1 text-xs text-amber-900">
                          {evt.repertoire
                            .filter((piece, index, list) => list.indexOf(piece) === index)
                            .map((piece) => (
                            <li key={piece} className="flex items-center gap-1">
                              <span className="text-amber-700">•</span>
                              <ScoreLink
                                title={piece}
                                url={uploadedScoreUrl(scorePieces, piece)}
                              />
                              {isTrialPiece(evt, piece) && (
                                <span className="text-amber-700">*</span>
                              )}
                              {isWomenOnlyPiece(evt, piece) && (
                                <span className="text-amber-700">
                                  {evt.womenOnlyLabel || "solo mujeres"}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {evt.churchSongs?.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs text-amber-800">{evt.churchNote}</p>
                        <ul className="mt-1 space-y-1 text-xs text-amber-900">
                          {evt.churchSongs.map((song) => (
                            <li key={song.title} className="flex flex-wrap items-center gap-x-2">
                              <span>
                                <span className="text-amber-700">•</span>{" "}
                                <ScoreTitle>{song.title}</ScoreTitle>
                              </span>
                              {song.youtube && (
                                <a
                                  href={song.youtube}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline underline-offset-2 text-amber-800 hover:opacity-80"
                                >
                                  cómo suena
                                </a>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-amber-700 whitespace-nowrap">
                    {timeDifference(evt.date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 border rounded-lg bg-gray-50">
        <h3 className="text-lg font-medium mb-3">Agenda próxima</h3>
        <div className="space-y-3">
          {upcoming.length === 0 && (
            <p className="text-sm text-gray-600">No hay nada próximo.</p>
          )}
          {upcoming.map((item) => (
            <div key={item.id} className="flex items-center">
              <div
                className={`w-2 h-2 rounded-full mr-2 ${
                  item.type === "rehearsal" ? "bg-primary-500" : "bg-amber-500"
                }`}
              />
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {item.type === "rehearsal" ? "Ensayo" : "Evento"}
                  {item.title && item.title !== "Ensayo" ? ` · ${item.title}` : ""}
                </p>
                <p className="text-xs text-gray-600">
                  {formatWhen(item)}
                  {" · "}
                  {item.type === "rehearsal" ? item.location : item.venue}
                </p>
              </div>
              <div className="text-xs text-gray-500">
                {timeDifference(item.date)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
