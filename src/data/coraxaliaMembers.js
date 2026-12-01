/** Fixed Coraxalia seating roster — placeholders until a real member claims the seat */

export const CORAXALIA_ROSTER = [
  // Sopranos (~10) — left · front=*1 · back=*2
  { id: "roster-1", name: "María García", cuerda: "soprano1", placeholder: true },
  { id: "roster-2", name: "Laura Martínez", cuerda: "soprano1", placeholder: true },
  { id: "roster-3", name: "Ana Rodríguez", cuerda: "soprano1", placeholder: true },
  { id: "roster-4", name: "Carmen López", cuerda: "soprano1", placeholder: true },
  { id: "roster-5", name: "Patricia Ruiz", cuerda: "soprano1", placeholder: true },
  { id: "roster-6", name: "Irene Castro", cuerda: "soprano2", placeholder: true },
  { id: "roster-7", name: "Nuria Ortega", cuerda: "soprano2", placeholder: true },
  { id: "roster-8", name: "Clara Jiménez", cuerda: "soprano2", placeholder: true },
  { id: "roster-9", name: "Beatriz Molina", cuerda: "soprano2", placeholder: true },
  { id: "roster-10", name: "Paula Serrano", cuerda: "soprano2", placeholder: true },
  // Tenores (4)
  { id: "roster-11", name: "David González", cuerda: "tenor1", placeholder: true },
  { id: "roster-12", name: "Pablo Ruiz", cuerda: "tenor1", placeholder: true },
  { id: "roster-13", name: "Javier Hernández", cuerda: "tenor2", placeholder: true },
  { id: "roster-14", name: "Alejandro Jiménez", cuerda: "tenor2", placeholder: true },
  // Bajos (4)
  { id: "roster-15", name: "Carlos Moreno", cuerda: "bajo1", placeholder: true },
  { id: "roster-16", name: "Miguel Torres", cuerda: "bajo1", placeholder: true },
  { id: "roster-17", name: "Antonio Gutiérrez", cuerda: "bajo2", placeholder: true },
  { id: "roster-18", name: "José Navarro", cuerda: "bajo2", placeholder: true },
  // Contraltos (~10) — right
  { id: "roster-19", name: "Elena Sánchez", cuerda: "contraalto1", placeholder: true },
  { id: "roster-20", name: "Sofía Pérez", cuerda: "contraalto1", placeholder: true },
  { id: "roster-21", name: "Lucía Fernández", cuerda: "contraalto1", placeholder: true },
  { id: "roster-22", name: "Isabel Díaz", cuerda: "contraalto1", placeholder: true },
  { id: "roster-23", name: "Marta Romero", cuerda: "contraalto1", placeholder: true },
  { id: "roster-24", name: "Raquel Vargas", cuerda: "contraalto2", placeholder: true },
  { id: "roster-25", name: "Andrea Blanco", cuerda: "contraalto2", placeholder: true },
  { id: "roster-26", name: "Inés Delgado", cuerda: "contraalto2", placeholder: true },
  { id: "roster-27", name: "Silvia Cabrera", cuerda: "contraalto2", placeholder: true },
  { id: "roster-28", name: "Natalia Prieto", cuerda: "contraalto2", placeholder: true },
];

/**
 * Merge fixed placeholder seats with real members.
 * Prefer users.roster_seat_id; fall back to cuerda fill for unassigned.
 * attendance keyed by seat id when linked member said Voy.
 *
 * @param {Array} roster
 * @param {Array<{id,name,cuerda,roster_seat_id?}>} choirMembers
 * @param {Record<string, boolean|undefined>} rsvpByUserId
 */
export function buildAttendanceSeating(roster, choirMembers, rsvpByUserId) {
  const seats = (roster || []).map((s) => ({
    ...s,
    linkedUserId: null,
    isPlaceholder: true,
  }));
  const placed = new Set();

  // 1) Explicit seat claims (roster_seat_id)
  (choirMembers || []).forEach((m) => {
    if (!m.roster_seat_id) return;
    const seat = seats.find((s) => s.id === m.roster_seat_id);
    if (!seat || seat.linkedUserId) return;
    seat.linkedUserId = m.id;
    seat.name = m.name;
    seat.isPlaceholder = false;
    if (m.cuerda) seat.cuerda = m.cuerda;
    placed.add(m.id);
  });

  // 2) Unassigned real members → next free seat of their cuerda
  const byCuerda = {};
  (choirMembers || []).forEach((m) => {
    if (placed.has(m.id) || !m.cuerda) return;
    if (!byCuerda[m.cuerda]) byCuerda[m.cuerda] = [];
    byCuerda[m.cuerda].push(m);
  });

  Object.entries(byCuerda).forEach(([cuerda, members]) => {
    const open = seats.filter((s) => !s.linkedUserId && s.cuerda === cuerda);
    members.forEach((m, i) => {
      const seat = open[i];
      if (!seat) {
        seats.push({
          id: `extra-${m.id}`,
          name: m.name,
          cuerda: m.cuerda,
          linkedUserId: m.id,
          isPlaceholder: false,
          placeholder: false,
        });
        placed.add(m.id);
        return;
      }
      seat.linkedUserId = m.id;
      seat.name = m.name;
      seat.isPlaceholder = false;
      placed.add(m.id);
    });
  });

  const attendanceByUserId = {};
  seats.forEach((seat) => {
    if (seat.linkedUserId && rsvpByUserId?.[seat.linkedUserId] === true) {
      attendanceByUserId[seat.id] = true;
    }
  });

  return { members: seats, attendanceByUserId };
}
