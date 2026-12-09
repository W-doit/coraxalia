const CATEGORIES = ["Navidad", "Sacro", "No Sacro"];

const isUuid = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(id || "")
  );

async function read(query) {
  try {
    return await query;
  } catch {
    return { data: null, error: true };
  }
}

let syncInFlight = null;

/**
 * Download the choir reads the screens use, so the same responses
 * are available offline and refresh the next time the device is online.
 */
export function syncAppData(supabase) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return Promise.resolve();
  }
  if (syncInFlight) return syncInFlight;
  syncInFlight = downloadLatest(supabase).finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}

async function downloadLatest(supabase) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return;

  await read(
    supabase
      .from("users")
      .select("id, username, role, image_url, nombre")
      .eq("id", userId)
      .single()
  );
  await read(
    supabase
      .from("users")
      .select("id, username, role, choir_id, image_url, nombre")
      .eq("id", userId)
      .single()
  );
  await read(
    supabase
      .from("users")
      .select("nombre, cuerda, fecha_nacimiento, localidad, image_url, role, choir_id")
      .eq("id", userId)
      .single()
  );
  await read(supabase.from("users").select("*").eq("id", userId).single());
  await read(
    supabase.from("users").select("choir_id, role, id").eq("id", userId).maybeSingle()
  );
  await read(
    supabase.from("users").select("choir_id, role").eq("id", userId).maybeSingle()
  );
  await read(
    supabase.from("users").select("choir_id, role").eq("id", userId).single()
  );
  await read(supabase.from("users").select("choir_id").eq("id", userId).maybeSingle());
  await read(
    supabase.from("users").select("role, choir_id").eq("id", userId).maybeSingle()
  );
  await read(
    supabase.from("users").select("role, choir_id").eq("id", userId).single()
  );
  await read(
    supabase
      .from("users")
      .select("id, roster_seat_id, cuerda, choir_id")
      .eq("id", userId)
      .maybeSingle()
  );

  await read(
    supabase.from("configuration").select("*").eq("user_id", userId).maybeSingle()
  );
  await read(
    supabase.from("configuration").select("*").eq("user_id", userId).single()
  );
  await read(
    supabase
      .from("configuration")
      .select("logo_url, theme_color")
      .eq("user_id", userId)
      .maybeSingle()
  );
  await read(
    supabase
      .from("configuration")
      .select("theme_color")
      .eq("user_id", userId)
      .maybeSingle()
  );

  const profile = await read(
    supabase.from("users").select("choir_id, role").eq("id", userId).maybeSingle()
  );
  const choirId = profile?.data?.choir_id;
  if (!choirId) return;

  await read(
    supabase.from("choirs").select("id, name, logo_url").eq("id", choirId).maybeSingle()
  );
  await read(supabase.from("choirs").select("id, name").eq("id", choirId).maybeSingle());

  await read(
    supabase
      .from("users")
      .select("id, nombre, username, email, fecha_nacimiento")
      .eq("choir_id", choirId)
  );
  await read(
    supabase
      .from("users")
      .select(
        "id, nombre, username, image_url, cuerda, sobre_mi, instagram, facebook, role"
      )
      .eq("choir_id", choirId)
  );
  await read(
    supabase
      .from("users")
      .select("id, nombre, username, email, cuerda, roster_seat_id")
      .eq("choir_id", choirId)
  );
  await read(
    supabase
      .from("users")
      .select("id, cuerda, roster_seat_id, choir_id")
      .eq("choir_id", choirId)
  );
  await read(
    supabase
      .from("users")
      .select("id, roster_seat_id")
      .eq("choir_id", choirId)
      .not("roster_seat_id", "is", null)
  );

  await read(
    supabase.from("concerts").select("id, title, date, repertoire").eq("choir_id", choirId)
  );
  await read(
    supabase.from("concerts").select("id, title, date").eq("choir_id", choirId)
  );
  const concerts = await read(
    supabase
      .from("concerts")
      .select("*")
      .eq("choir_id", choirId)
      .order("date", { ascending: true })
  );
  await read(
    supabase
      .from("concerts")
      .select("id, title, date, is_cancelled")
      .eq("choir_id", choirId)
      .order("date", { ascending: true })
  );
  await read(
    supabase
      .from("concert_attendance")
      .select("concert_id, attending")
      .eq("user_id", userId)
  );
  await read(
    supabase
      .from("repertoire_pieces")
      .select("id, title, created_by, created_at")
      .eq("choir_id", choirId)
      .order("created_at", { ascending: false })
  );
  await read(
    supabase
      .from("concerts")
      .select("id, title, date, created_at, is_cancelled")
      .eq("choir_id", choirId)
      .order("created_at", { ascending: false })
  );
  await read(
    supabase.from("users").select("choir_id, role").eq("id", userId).maybeSingle()
  );
  const concertIds = (concerts?.data || []).map((row) => row.id).filter(isUuid);
  if (concertIds.length) {
    await read(
      supabase
        .from("concert_attendance")
        .select("concert_id, user_id, attending")
        .in("concert_id", concertIds)
    );
  }

  await read(
    supabase.from("choir_info").select("*").eq("choir_id", choirId).maybeSingle()
  );
  await read(
    supabase
      .from("choir_board")
      .select("name, position")
      .eq("choir_id", choirId)
      .order("order_index")
  );

  await read(
    supabase
      .from("repertoire_pieces")
      .select("id, title, category, created_at")
      .eq("choir_id", choirId)
      .order("created_at", { ascending: true })
  );
  const pieces = await read(
    supabase
      .from("repertoire_pieces")
      .select("*")
      .eq("choir_id", choirId)
      .order("title")
  );
  for (const category of CATEGORIES) {
    await read(
      supabase
        .from("repertoire_pieces")
        .select("*")
        .eq("choir_id", choirId)
        .order("title")
        .eq("category", category)
    );
  }
  for (const piece of pieces?.data || []) {
    if (!piece?.id) continue;
    await read(
      supabase
        .from("piece_notes")
        .select("*")
        .eq("piece_id", piece.id)
        .order("created_at", { ascending: true })
    );
  }
}
