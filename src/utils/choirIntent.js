const STORAGE_KEY = "coraxalia_choir_intent";

export function setChoirIntent({ choirName, role, createOwn = false }) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ choirName, role, createOwn })
  );
}

export function getChoirIntent() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export function clearChoirIntent() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Applies a homepage choir/role choice after login.
 * Returns the role to route with, or null if no intent / create-own flow.
 */
export async function applyChoirIntent(supabase, userId) {
  const intent = getChoirIntent();
  if (!intent) return null;

  if (intent.createOwn) {
    clearChoirIntent();
    return { route: "/create-choir" };
  }

  if (!intent.choirName || !intent.role) {
    clearChoirIntent();
    return null;
  }

  let { data: choir, error: findError } = await supabase
    .from("choirs")
    .select("id, name")
    .ilike("name", intent.choirName)
    .maybeSingle();

  if (findError) {
    console.error("Find choir error:", findError);
    return null;
  }

  if (!choir) {
    clearChoirIntent();
    return { route: "/choose-choir" };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role, choir_id")
    .eq("id", userId)
    .maybeSingle();

  if (intent.role === "admin") {
    const alreadyAdmin =
      profile?.role === "admin" && profile?.choir_id === choir.id;
    clearChoirIntent();
    if (alreadyAdmin) return { role: "admin", route: "/dashboard/admin" };
    return { route: profile?.choir_id ? undefined : "/choose-choir" };
  }

  if (profile?.choir_id && profile.choir_id !== choir.id) {
    clearChoirIntent();
    return null;
  }

  const { error: updateError } = await supabase
    .from("users")
    .update({
      role: "member",
      choir_id: choir.id,
    })
    .eq("id", userId);

  if (updateError) {
    console.error("Assign choir error:", updateError);
    return null;
  }

  clearChoirIntent();

  return {
    role: "member",
    route: "/dashboard/member",
  };
}
