/** Coraxalia December schedule — rehearsals vs public events */

export const REGULAR_REHEARSAL_PLACE = "Local de ensayo";

export const rehearsals = [
  {
    id: "reh-2026-12-02",
    title: "Ensayo general con la orquesta",
    date: "2026-12-02T20:00:00+01:00",
    location: "Casa de asociaciones",
    notes: "Miércoles 2 · 20:00",
  },
  {
    id: "reh-2026-12-03",
    title: "General de villancicos",
    date: "2026-12-03T20:00:00+01:00",
    location: REGULAR_REHEARSAL_PLACE,
    notes: "Jueves 3 · preparación para el día 5 en Algarrobo",
    hasTime: false,
  },
  {
    id: "reh-2026-12-07",
    title: "Ensayo Misa Nerja y repaso villancicos",
    date: "2026-12-07T12:00:00+01:00",
    location: REGULAR_REHEARSAL_PLACE,
    notes: "Lunes 7 · Local de ensayo",
    hasTime: false,
  },
];

export const events = [
  {
    id: "evt-2026-12-04",
    title: "Alumbrado navideño con orquesta",
    date: "2026-12-04T18:00:00+01:00",
    venue: "Plaza de las Carmelitas",
    address: "Vélez-Málaga",
    description: "Viernes 4 · 18:00 h aprox.",
    repertoire: ["Happy Xmas", "La nieve", "When you believe"],
  },
  {
    id: "evt-2026-12-05",
    title: "Concierto Mercadillo Algarrobo",
    date: "2026-12-05T17:00:00+01:00",
    venue: "Mercadillo de Algarrobo",
    address: "Algarrobo",
    description: "Sábado 5 · 17:00 h",
    repertoire: [],
  },
  {
    id: "evt-2026-12-10",
    title: "Misa Nerja",
    date: "2026-12-10T16:00:00+01:00",
    venue: "Nerja",
    address: "Nerja",
    description: "Jueves 10 · 16:00 h",
    repertoire: [],
  },
  {
    id: "evt-2026-12-13",
    title: "Concierto Tartessos",
    date: "2026-12-13T18:00:00+01:00",
    venue: "Tartessos",
    address: "La Cala del Moral",
    description: "Domingo 13 · 18:00 h",
    repertoire: [],
  },
  {
    id: "evt-2026-12-17",
    title: "Concierto Algarrobo y cena de Navidad",
    date: "2026-12-17T12:00:00+01:00",
    venue: "Algarrobo",
    address: "Algarrobo",
    description: "Jueves 17 · concierto y merecidísima cena de Navidad",
    repertoire: [],
    hasTime: false,
  },
];

export function upcomingItems(now = new Date()) {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const reh = rehearsals
    .filter((r) => new Date(r.date) >= startOfToday)
    .map((r) => ({ ...r, type: "rehearsal" }));
  const evt = events
    .filter((e) => new Date(e.date) >= startOfToday)
    .map((e) => ({ ...e, type: "event" }));

  return [...reh, ...evt].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );
}

export function nextRehearsal(now = new Date()) {
  return (
    upcomingItems(now).find((i) => i.type === "rehearsal") ||
    rehearsals[rehearsals.length - 1]
  );
}

export function nextEvent(now = new Date()) {
  return (
    upcomingItems(now).find((i) => i.type === "event") ||
    events[events.length - 1]
  );
}
