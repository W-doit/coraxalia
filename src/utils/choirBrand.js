/** Choir name + the picture the admin uploaded. Members can read choirs.logo_url. */

export async function fetchChoirBrand(supabase, userId) {
  if (!userId) return null;

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("choir_id, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile?.choir_id) return null;

  let name = "Coraxalia";
  let logoUrl = "";

  const withLogo = await supabase
    .from("choirs")
    .select("id, name, logo_url")
    .eq("id", profile.choir_id)
    .maybeSingle();

  if (withLogo.error) {
    const basic = await supabase
      .from("choirs")
      .select("id, name")
      .eq("id", profile.choir_id)
      .maybeSingle();
    if (basic.data?.name) name = basic.data.name;
  } else if (withLogo.data) {
    name = withLogo.data.name || name;
    logoUrl = withLogo.data.logo_url || "";
  }

  const { data: config } = await supabase
    .from("configuration")
    .select("logo_url, theme_color")
    .eq("user_id", userId)
    .maybeSingle();

  if (!logoUrl && config?.logo_url) {
    logoUrl = config.logo_url;
    if (profile.role === "admin") {
      await supabase
        .from("choirs")
        .update({ logo_url: logoUrl })
        .eq("id", profile.choir_id);
    }
  }

  return {
    id: profile.choir_id,
    name,
    logoUrl,
    themeColor: config?.theme_color || null,
  };
}

export async function persistChoirLogo(supabase, userId, logoUrl) {
  if (!userId) return;

  const { data: profile } = await supabase
    .from("users")
    .select("choir_id")
    .eq("id", userId)
    .maybeSingle();

  if (profile?.choir_id) {
    const { error } = await supabase
      .from("choirs")
      .update({ logo_url: logoUrl })
      .eq("id", profile.choir_id);
    if (error) console.warn("Could not save choir logo:", error.message);
  }

  const { data: existing } = await supabase
    .from("configuration")
    .select("theme_color")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("configuration")
      .update({ logo_url: logoUrl })
      .eq("user_id", userId);
  } else {
    await supabase.from("configuration").insert({
      user_id: userId,
      theme_color: "#f97316",
      logo_url: logoUrl,
    });
  }
}
