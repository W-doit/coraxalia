import { CORAXALIA_ROSTER } from "../data/coraxaliaMembers";
import { loadChoirScope } from "./choirScope";

/**
 * Assign a free roster seat of the member's cuerda.
 * Fake seats stay until a real member with that cuerda claims one.
 */
export async function assignRosterSeat(
  supabase,
  userId,
  { cuerda, choirId, forceReassign = false } = {}
) {
  if (!supabase || !userId || !choirId || !cuerda) {
    return { seatId: null, reason: "missing_data" };
  }

  const scope = await loadChoirScope(supabase, choirId);
  if (!scope.isCoraxalia) {
    return { seatId: null, reason: "other_choir" };
  }

  const { data: me, error: meError } = await supabase
    .from("users")
    .select("id, roster_seat_id, cuerda, choir_id")
    .eq("id", userId)
    .maybeSingle();

  if (meError) {
    // Column may not exist until migration is applied
    console.warn("roster seat read:", meError.message);
    return { seatId: null, reason: "schema" };
  }

  const currentSeat = CORAXALIA_ROSTER.find((s) => s.id === me?.roster_seat_id);
  if (
    me?.roster_seat_id &&
    currentSeat &&
    currentSeat.cuerda === cuerda &&
    !forceReassign
  ) {
    return { seatId: me.roster_seat_id, reason: "kept" };
  }

  const { data: peers, error: peersError } = await supabase
    .from("users")
    .select("id, roster_seat_id")
    .eq("choir_id", choirId)
    .not("roster_seat_id", "is", null);

  if (peersError) {
    console.warn("roster peers:", peersError.message);
    return { seatId: null, reason: "schema" };
  }

  const taken = new Set(
    (peers || [])
      .filter((p) => p.id !== userId)
      .map((p) => p.roster_seat_id)
      .filter(Boolean)
  );

  // Prefer keeping same seat if cuerda still matches after force
  if (
    me?.roster_seat_id &&
    currentSeat?.cuerda === cuerda &&
    !taken.has(me.roster_seat_id)
  ) {
    return { seatId: me.roster_seat_id, reason: "kept" };
  }

  const free = CORAXALIA_ROSTER.find(
    (s) => s.cuerda === cuerda && !taken.has(s.id)
  );

  if (!free) {
    return { seatId: null, reason: "full" };
  }

  const { error: updateError } = await supabase
    .from("users")
    .update({ roster_seat_id: free.id })
    .eq("id", userId);

  if (updateError) {
    console.warn("roster seat update:", updateError.message);
    return { seatId: null, reason: "update_failed" };
  }

  return { seatId: free.id, reason: "assigned", placeholderName: free.name };
}

/** Backfill seats for everyone in a choir who has cuerda but no seat yet */
export async function ensureChoirSeatAssignments(supabase, choirId) {
  if (!supabase || !choirId) return;

  const { data: members, error } = await supabase
    .from("users")
    .select("id, cuerda, roster_seat_id, choir_id")
    .eq("choir_id", choirId);

  if (error || !members?.length) return;

  for (const m of members) {
    if (!m.cuerda) continue;
    if (m.roster_seat_id) {
      const seat = CORAXALIA_ROSTER.find((s) => s.id === m.roster_seat_id);
      if (seat && seat.cuerda === m.cuerda) continue;
    }
    await assignRosterSeat(supabase, m.id, {
      cuerda: m.cuerda,
      choirId,
      forceReassign: Boolean(m.roster_seat_id),
    });
  }
}

export function getSeatLabel(seatId) {
  const seat = CORAXALIA_ROSTER.find((s) => s.id === seatId);
  if (!seat) return null;
  return {
    id: seat.id,
    placeholderName: seat.name,
    cuerda: seat.cuerda,
  };
}
