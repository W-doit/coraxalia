/** Built-in Coraxalia schedule, roster, and scores belong only to Coraxalia. */

export const CORAXALIA_CHOIR_ID = "61c1ac16-4506-42e9-8969-884079d9043e";

export function isCoraxaliaName(name) {
  const value = String(name || "")
    .trim()
    .toLowerCase();
  return value === "coraxalia" || value === "coral coraxalia";
}

export function isCoraxaliaChoir(choir) {
  if (!choir) return false;
  if (typeof choir === "string") {
    return choir === CORAXALIA_CHOIR_ID || isCoraxaliaName(choir);
  }
  return choir.id === CORAXALIA_CHOIR_ID || isCoraxaliaName(choir.name);
}

export async function loadChoirScope(supabase, choirId) {
  if (!choirId) {
    return { choirId: null, name: "", isCoraxalia: false };
  }

  const { data } = await supabase
    .from("choirs")
    .select("id, name")
    .eq("id", choirId)
    .maybeSingle();

  return {
    choirId,
    name: data?.name || "",
    isCoraxalia: isCoraxaliaChoir(data || { id: choirId }),
  };
}
