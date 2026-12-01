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
    const { data: created, error: createError } = await supabase
      .from("choirs")
      .insert([{ name: intent.choirName }])
      .select("id, name")
      .single();

    if (createError) {
      console.error("Create choir error:", createError);
      return null;
    }
    choir = created;
  }

  const { error: updateError } = await supabase
    .from("users")
    .update({
      role: intent.role,
      choir_id: choir.id,
    })
    .eq("id", userId);

  if (updateError) {
    console.error("Assign choir error:", updateError);
    return null;
  }

  clearChoirIntent();

  return {
    role: intent.role,
    route:
      intent.role === "admin" ? "/dashboard/admin" : "/dashboard/member",
  };
}
