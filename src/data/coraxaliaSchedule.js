/** Coraxalia December schedule — rehearsals vs public events */

export const REGULAR_REHEARSAL_PLACE = "Local de ensayo";

/** Order for the Nerja mass, and for a rehearsal that is only that mass. */
export const NERJA_REPERTOIRE = [
  "Christmas Lullaby",
  "El romance del ciego",
  "Le message des anges",
  "Tu scendi dalle stelle",
  "Gloria",
];

/** Programme sung at the Algarrobo Costa market concert. */
export const ALGARROBO_REPERTOIRE = [
  "No la devemos dormir",
  "Dadme albricias",
  "Dindirindin",
  "Villancico mejicano",
  "Adeste fideles",
  "Noche de paz",
  "Christmas Lullaby",
  "White Christmas",
  "Tu scendi dalle stelle",
  "Les mesages des anges",
  "El romance del ciego",
  "Campanas de la mezquita",
  "Bis: Gloria",
];

function pieceKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^bis:\s*/, "")
    .replace(/\b(le|les|la|el|the)\b/g, "")
    .replace(/mesages|messages/g, "message")
    .replace(/\s+/g, " ")
    .trim();
}

function samePiece(a, b) {
  return pieceKey(a) === pieceKey(b);
}

/**
 * Carols the church sings at the Nerja mass. The choir may join.
 * Links are simple church recordings of the usual tune.
 */
export const NERJA_CHURCH_SONGS = [
  {
    title: "Hark, the herald-angels sing",
    youtube: "https://www.youtube.com/watch?v=lFEfIZJfI2o",
  },
  {
    title: "It came upon the midnight clear",
    youtube: "https://www.youtube.com/watch?v=hBiKxP3-vLA",
  },
  {
    title: "The Virgin Mary had a baby boy",
    youtube: "https://www.youtube.com/watch?v=kOiwbABmhcU",
  },
  {
    title: "In the bleak mid-winter",
    youtube: "https://www.youtube.com/watch?v=xAzQIS4-MpY",
  },
  {
    title: "Go tell it on the mountains",
    youtube: "https://www.youtube.com/watch?v=0LZ4e4O6WFA",
  },
  {
    title: "See him lying on a bed of straw",
    youtube: "https://www.youtube.com/watch?v=V4B72ZFwhBM",
  },
  {
    title: "Silent night, Holy night",
    youtube: "https://www.youtube.com/watch?v=72krj6wK1PU",
  },
  {
    title: "O come, all ye faithful",
    youtube: "https://www.youtube.com/watch?v=rKg_87oMi0A",
  },
];

export const NERJA_CHURCH_NOTE =
  "La iglesia canta estos villancicos. Podemos unirnos si queremos.";

/** Sunday 13 at Tartessos. Starred titles are tried at rehearsal and sung only if they hold. */
export const TARTESSOS_REPERTOIRE = [
  "Zorongo",
  "Te quiero",
  "A tu lado",
  "A la fuente del olivo",
  "No la devemos dormir",
  "Dadme albricias",
  "Dindirindin",
  "Adeste fideles",
  "Noche de paz",
  "Christmas Lullaby",
  "White Christmas",
  "Tu scendi dalle stelle",
  "Les mesages des anges",
  "Campanas de la mezquita",
  "When you believe",
  "Gloria",
  "Bis: Siyahamba",
];

export const TARTESSOS_TRY = [
  "Dadme albricias",
  "Campanas de la mezquita",
  "When you believe",
];

export const TARTESSOS_NOTE =
  "Las canciones con * las probaremos en el ensayo. Si salen bien se cantarán, si no, no.";

/** Thursday 17 at Algarrobo: Hark the Herald first, for the women only. */
export const ALGARROBO_DINNER_REPERTOIRE = [
  "Hark the Herald",
  "No la devemos dormir",
  "Dadme albricias",
  "Dindirindin",
  "Villancico mejicano",
  "Adeste fideles",
  "Noche de paz",
  "Christmas Lullaby",
  "White Christmas",
  "Tu scendi dalle stelle",
  "Les mesages des anges",
  "Campanas de la mezquita",
  "El romance del ciego",
  "Gloria",
];

export const ALGARROBO_DINNER_WOMEN_ONLY = ["Hark the Herald"];

/** Wednesday 20 January at Santa Ana, Algarrobo. Programme still provisional. */
export const SANTA_ANA_REPERTOIRE = [
  "O crux ave",
  "Kyrie",
  "Alleluya",
  "Jesu Rex admirabilis",
  "Sanctus",
  "Dona nobis pacem",
  "Ave verum",
  "O sacrum convivium",
  "Ave María",
];

export const SANTA_ANA_NOTE = "Programa provisional.";

/** Friday 19 February in Córdoba. Programme and order still provisional. */
export const LORCA_REPERTOIRE = [
  "Anda jaleo",
  "Nana de Sevilla",
  "Los cuatro muleros",
  "Orobroy",
  "La tarara",
  "Zorongo",
  "Nocturno 4",
  "La leyenda del tiempo",
  "La nieve",
];

export const LORCA_WOMEN_ONLY = ["Orobroy"];

export const LORCA_NOTE = "Programa provisional. Orden por confirmar.";

export function isTrialPiece(event, title) {
  const list = event?.tryPieces || [];
  return list.some((item) => samePiece(item, title));
}

export function isWomenOnlyPiece(event, title) {
  const list = event?.womenOnly || [];
  return list.some((item) => samePiece(item, title));
}

/** Nerja first, then the Algarrobo carols that are not already in that set. */
export const NERJA_AND_ALGARROBO_REPERTOIRE = [
  ...NERJA_REPERTOIRE,
  ...ALGARROBO_REPERTOIRE.filter(
    (piece) => !NERJA_REPERTOIRE.some((nerja) => samePiece(piece, nerja))
  ),
];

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
    title: "Misa Nerja y villancicos",
    date: "2026-12-07T17:30:00+01:00",
    location: REGULAR_REHEARSAL_PLACE,
    notes: "Lunes 7 · 17:30. Ensayaremos lo de Nerja y todos los villancicos.",
    repertoire: NERJA_AND_ALGARROBO_REPERTOIRE,
  },
  {
    id: "reh-2027-01-07",
    title: "Ensayo",
    date: "2027-01-07T12:00:00+01:00",
    location: REGULAR_REHEARSAL_PLACE,
    notes: "Jueves 7 de enero · vuelta tras las vacaciones",
    hasTime: false,
  },
  {
    id: "reh-weekly-thursday",
    title: "Ensayo",
    location: REGULAR_REHEARSAL_PLACE,
    whenLabel: "Jueves",
    weekdayOnly: true,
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
    repertoire: ALGARROBO_REPERTOIRE,
  },
  {
    id: "evt-2026-12-10",
    title: "Misa Nerja",
    date: "2026-12-10T16:00:00+01:00",
    venue: "Nerja",
    address: "Nerja",
    description: "Jueves 10 · 16:00 h",
    repertoire: NERJA_REPERTOIRE,
    churchNote: NERJA_CHURCH_NOTE,
    churchSongs: NERJA_CHURCH_SONGS,
  },
  {
    id: "evt-2026-12-13",
    title: "Concierto Tartessos",
    date: "2026-12-13T18:00:00+01:00",
    venue: "Tartessos",
    address: "La Cala del Moral",
    description: "Domingo 13 · llegada 16:30 · canto 18:00",
    repertoire: TARTESSOS_REPERTOIRE,
    tryPieces: TARTESSOS_TRY,
    repertoireNote: TARTESSOS_NOTE,
  },
  {
    id: "evt-2026-12-17",
    title: "Concierto Algarrobo y cena de Navidad",
    date: "2026-12-17T19:00:00+01:00",
    venue: "Algarrobo",
    address: "Algarrobo",
    description: "Jueves 17 · canto 19:00 · concierto y merecidísima cena de Navidad",
    repertoire: ALGARROBO_DINNER_REPERTOIRE,
    womenOnly: ALGARROBO_DINNER_WOMEN_ONLY,
  },
  {
    id: "evt-2027-01-20",
    title: "Concierto Parroquia de Santa Ana",
    date: "2027-01-20T12:00:00+01:00",
    venue: "Parroquia de Santa Ana",
    address: "Algarrobo",
    description: "Miércoles 20 · provisional",
    hasTime: false,
    repertoire: SANTA_ANA_REPERTOIRE,
    repertoireNote: SANTA_ANA_NOTE,
  },
  {
    id: "evt-2027-02-19",
    title: "Lorca Sinfónico",
    date: "2027-02-19T12:00:00+01:00",
    venue: "Córdoba",
    address: "Córdoba",
    description: "Viernes 19 · provisional",
    hasTime: false,
    repertoire: LORCA_REPERTOIRE,
    womenOnly: LORCA_WOMEN_ONLY,
    womenOnlyLabel: "solo chicas",
    repertoireNote: LORCA_NOTE,
  },
];

export function startOfToday(now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start;
}

/** True for today and later. Earlier calendar days are past. */
export function isCurrentOrUpcoming(date, now = new Date()) {
  if (!date) return false;
  return new Date(date) >= startOfToday(now);
}

export function isUpcomingRehearsal(item, now = new Date()) {
  return Boolean(item?.weekdayOnly) || isCurrentOrUpcoming(item?.date, now);
}

export function sortByWhen(items) {
  return [...items].sort((a, b) => {
    if (a.weekdayOnly && !b.weekdayOnly) return 1;
    if (!a.weekdayOnly && b.weekdayOnly) return -1;
    return new Date(a.date) - new Date(b.date);
  });
}

export function upcomingRehearsals(now = new Date()) {
  return sortByWhen(rehearsals.filter((item) => isUpcomingRehearsal(item, now)));
}

export function upcomingEvents(now = new Date()) {
  return events.filter((item) => isCurrentOrUpcoming(item.date, now));
}

/** Concerts and rehearsals that already have a programmed piece list. */
export function listedProgrammes(now = new Date()) {
  return [
    ...rehearsals.map((item) => ({ ...item, kind: "rehearsal" })),
    ...events.map((item) => ({ ...item, kind: "event" })),
  ]
    .filter(
      (item) =>
        Array.isArray(item.repertoire) &&
        item.repertoire.length > 0 &&
        isCurrentOrUpcoming(item.date, now)
    )
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

export function upcomingItems(now = new Date()) {
  const reh = upcomingRehearsals(now).map((item) => ({
    ...item,
    type: "rehearsal",
  }));
  const evt = upcomingEvents(now).map((item) => ({
    ...item,
    type: "event",
  }));

  return sortByWhen([...reh, ...evt]);
}

export function nextRehearsal(now = new Date()) {
  return upcomingItems(now).find((item) => item.type === "rehearsal") || null;
}

export function nextEvent(now = new Date()) {
  return upcomingItems(now).find((item) => item.type === "event") || null;
}
