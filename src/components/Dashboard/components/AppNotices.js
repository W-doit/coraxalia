import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell, CalendarCheck, Music, UserRound } from "lucide-react";
import ScoreTitle from "./ScoreTitle";
import { supabase } from "../../../supabase/client";
import { events as scheduleEvents, isCurrentOrUpcoming } from "../../../data/coraxaliaSchedule";
import {
  checkChoirAlerts,
  clearChoirAlerts,
  popChoirNotification,
  requestAlertPermission,
} from "../../../utils/choirAlerts";

const PROFILE_FIELDS = [
  "nombre",
  "cuerda",
  "fecha_nacimiento",
  "localidad",
  "image_url",
];

function sameConcertTitleDate(a, b) {
  const day = (value) => String(value || "").slice(0, 10);
  return (
    String(a?.title || "").trim().toLowerCase() ===
      String(b?.title || "").trim().toLowerCase() &&
    day(a?.date) === day(b?.date)
  );
}

function readLocalRsvp(userId) {
  try {
    return JSON.parse(localStorage.getItem(`coraxalia_rsvp_${userId}`) || "{}");
  } catch {
    return {};
  }
}

function missingProfileFields(profile) {
  if (!profile || profile.role === "admin") return [];
  return PROFILE_FIELDS.filter((field) => {
    const value = profile[field];
    if (value == null) return true;
    const text = String(value).trim();
    if (!text) return true;
    if (field === "image_url" && text.includes("placeholder-avatar")) return true;
    return false;
  });
}

function concertIsAnswered(concert, localRsvp, dbById) {
  if (typeof dbById[concert.id] === "boolean") return true;
  if (typeof localRsvp[concert.id] === "boolean") return true;
  const schedule = scheduleEvents.find((item) => sameConcertTitleDate(item, concert));
  if (schedule && typeof localRsvp[schedule.id] === "boolean") return true;
  return false;
}

function alertLine(items, oneKey, manyKey, t) {
  if (!items.length) return "";
  if (items.length === 1) return t(oneKey, { title: items[0].title });
  return t(manyKey, { count: items.length });
}

export default function AppNotices({
  onOpenProfile,
  onOpenConcerts,
  onOpenScores,
  activeSection,
}) {
  const { t } = useTranslation();
  const [gaps, setGaps] = useState([]);
  const [pending, setPending] = useState(0);
  const [scoreAlerts, setScoreAlerts] = useState([]);
  const [eventAlerts, setEventAlerts] = useState([]);
  const [canAskAlerts, setCanAskAlerts] = useState(false);
  const popped = useRef(new Set());

  const load = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) {
      setGaps([]);
      setPending(0);
      return;
    }

    const { data: profile } = await supabase
      .from("users")
      .select("nombre, cuerda, fecha_nacimiento, localidad, image_url, role, choir_id")
      .eq("id", userId)
      .single();

    setGaps(missingProfileFields(profile));

    if (!profile?.choir_id || profile.role === "admin") {
      setPending(0);
      return;
    }

    const { data: concerts } = await supabase
      .from("concerts")
      .select("id, title, date, is_cancelled")
      .eq("choir_id", profile.choir_id)
      .order("date", { ascending: true });

    const upcoming = (concerts || []).filter(
      (concert) => !concert.is_cancelled && isCurrentOrUpcoming(concert.date)
    );

    const localRsvp = readLocalRsvp(userId);
    const { data: rows } = await supabase
      .from("concert_attendance")
      .select("concert_id, attending")
      .eq("user_id", userId);
    const dbById = Object.fromEntries(
      (rows || []).map((row) => [row.concert_id, row.attending])
    );

    setPending(
      upcoming.filter((concert) => !concertIsAnswered(concert, localRsvp, dbById)).length
    );
  }, []);

  const refreshAlerts = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return;
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "default" &&
      !popped.current.has("permission")
    ) {
      popped.current.add("permission");
      requestAlertPermission();
    }
    const next = await checkChoirAlerts(supabase, userId);
    const pieces = next?.unreadPieces || [];
    const events = next?.unreadConcerts || [];
    setScoreAlerts(pieces);
    setEventAlerts(events);
    setCanAskAlerts(
      typeof Notification !== "undefined" && Notification.permission === "default"
    );

    const freshPieces = next?.freshPieces || [];
    const freshEvents = next?.freshConcerts || [];
    if (freshPieces.length) {
      const key = freshPieces.map((item) => item.id).join(",");
      if (!popped.current.has(key)) {
        popped.current.add(key);
        popChoirNotification({
          title: alertLine(freshPieces, "notices.scoreOne", "notices.scoreMany", t),
          body: t("notices.scoreHint"),
          tag: "notae-score",
        });
      }
    }
    if (freshEvents.length) {
      const key = freshEvents.map((item) => item.id).join(",");
      if (!popped.current.has(`event:${key}`)) {
        popped.current.add(`event:${key}`);
        popChoirNotification({
          title: alertLine(freshEvents, "notices.eventOne", "notices.eventMany", t),
          body: t("notices.eventHint"),
          tag: "notae-event",
        });
      }
    }
  }, [t]);

  useEffect(() => {
    load();
    refreshAlerts();
    const refresh = () => load();
    const onAlerts = () => refreshAlerts();
    window.addEventListener("profile-updated", refresh);
    window.addEventListener("attendance-updated", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("choir-alerts", onAlerts);
    window.addEventListener("focus", onAlerts);
    const timer = window.setInterval(onAlerts, 30000);
    let channel;
    supabase.auth.getSession().then(({ data: { session } }) => {
      const userId = session?.user?.id;
      if (!userId) return;
      supabase
        .from("users")
        .select("choir_id")
        .eq("id", userId)
        .maybeSingle()
        .then(({ data }) => {
          if (!data?.choir_id) return;
          channel = supabase
            .channel(`choir-alerts-${data.choir_id}`)
            .on(
              "postgres_changes",
              { event: "INSERT", schema: "public", table: "repertoire_pieces", filter: `choir_id=eq.${data.choir_id}` },
              onAlerts
            )
            .on(
              "postgres_changes",
              { event: "INSERT", schema: "public", table: "concerts", filter: `choir_id=eq.${data.choir_id}` },
              onAlerts
            )
            .subscribe();
        });
    });
    return () => {
      window.removeEventListener("profile-updated", refresh);
      window.removeEventListener("attendance-updated", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("choir-alerts", onAlerts);
      window.removeEventListener("focus", onAlerts);
      window.clearInterval(timer);
      if (channel) supabase.removeChannel(channel);
    };
  }, [load, refreshAlerts]);

  useEffect(() => {
    if (!activeSection) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      const userId = session?.user?.id;
      if (!userId) return;
      if (activeSection === "repertorio" || activeSection === "repertoire") {
        clearChoirAlerts(userId, "pieces");
      }
      if (activeSection === "conciertos" || activeSection === "concerts") {
        clearChoirAlerts(userId, "concerts");
      }
    });
  }, [activeSection]);

  if (!gaps.length && !pending && !scoreAlerts.length && !eventAlerts.length) return null;

  const fieldList = gaps.map((field) => t(`notices.fields.${field}`)).join(", ");

  return (
    <div className="sticky top-0 z-20 space-y-2 bg-white pb-2 pr-3 pt-3">
      {gaps.length > 0 && (
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex w-full items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-amber-950 shadow-sm"
        >
          <UserRound className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            <span className="flex items-center gap-2 font-semibold">
              <Bell className="h-4 w-4" />
              {t("notices.profileTitle")}
            </span>
            <span className="mt-0.5 block text-sm">
              {t("notices.profileText", { fields: fieldList })}
            </span>
          </span>
        </button>
      )}
      {pending > 0 && (
        <button
          type="button"
          onClick={onOpenConcerts}
          className="flex w-full items-start gap-3 rounded-xl border border-sky-300 bg-sky-50 px-4 py-3 text-left text-sky-950 shadow-sm"
        >
          <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            <span className="flex items-center gap-2 font-semibold">
              <Bell className="h-4 w-4" />
              {pending === 1 ? t("notices.concertsOne") : t("notices.concertsMany", { count: pending })}
            </span>
            <span className="mt-0.5 block text-sm">{t("notices.concertsHint")}</span>
          </span>
        </button>
      )}
      {scoreAlerts.length > 0 && (
        <button
          type="button"
          onClick={async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user?.id) clearChoirAlerts(session.user.id, "pieces");
            onOpenScores?.();
          }}
          className="flex w-full items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-left text-emerald-950 shadow-sm"
        >
          <Music className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            <span className="flex items-center gap-2 font-semibold">
              <Bell className="h-4 w-4" />
              {scoreAlerts.length === 1 ? (
                <>
                  {t("notices.scoreOne")}{" "}
                  <ScoreTitle>{scoreAlerts[0].title}</ScoreTitle>
                </>
              ) : (
                alertLine(scoreAlerts, "notices.scoreOne", "notices.scoreMany", t)
              )}
            </span>
            <span className="mt-0.5 block text-sm">{t("notices.scoreHint")}</span>
          </span>
        </button>
      )}
      {eventAlerts.length > 0 && (
        <button
          type="button"
          onClick={async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user?.id) clearChoirAlerts(session.user.id, "concerts");
            onOpenConcerts?.();
          }}
          className="flex w-full items-start gap-3 rounded-xl border border-violet-300 bg-violet-50 px-4 py-3 text-left text-violet-950 shadow-sm"
        >
          <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            <span className="flex items-center gap-2 font-semibold">
              <Bell className="h-4 w-4" />
              {alertLine(eventAlerts, "notices.eventOne", "notices.eventMany", t)}
            </span>
            <span className="mt-0.5 block text-sm">{t("notices.eventHint")}</span>
          </span>
        </button>
      )}
      {(scoreAlerts.length > 0 || eventAlerts.length > 0) && canAskAlerts && (
        <button
          type="button"
          onClick={() => requestAlertPermission().then(() => setCanAskAlerts(false))}
          className="text-sm font-medium text-gray-700 underline underline-offset-2"
        >
          {t("notices.enableAlerts")}
        </button>
      )}
    </div>
  );
}
