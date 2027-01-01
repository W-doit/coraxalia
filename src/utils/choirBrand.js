/** Choir name + the picture the admin uploaded. The file lives in Storage. */

const LOGO_BUCKET = "logos";
const LOGO_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif"];

function logoExtension(file) {
  const ext = String(file?.name || "")
    .split(".")
    .pop()
    .toLowerCase();
  return LOGO_EXTENSIONS.includes(ext) ? ext : "png";
}

function choirLogoFolder(choirId) {
  return `logos/${choirId}`;
}

function publicLogoUrl(supabase, path) {
  const { data } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(path);
  return data?.publicUrl || "";
}

export async function uploadChoirLogoFile(supabase, choirId, file) {
  if (!choirId || !file) {
    throw new Error("Choose a choir picture to upload.");
  }

  const folder = choirLogoFolder(choirId);
  const path = `${folder}/logo.${logoExtension(file)}`;
  const listed = await supabase.storage.from(LOGO_BUCKET).list(folder);
  const stale = (listed.data || [])
    .filter((item) => /^logo\./i.test(item.name || ""))
    .map((item) => `${folder}/${item.name}`)
    .filter((item) => item !== path);

  if (stale.length) {
    await supabase.storage.from(LOGO_BUCKET).remove(stale);
  }

  const { error } = await supabase.storage.from(LOGO_BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw error;

  return publicLogoUrl(supabase, path);
}

export async function findStoredChoirLogo(supabase, choirId) {
  if (!choirId) return "";

  const folder = choirLogoFolder(choirId);
  const listed = await supabase.storage.from(LOGO_BUCKET).list(folder);
  const stored = (listed.data || []).find((item) => /^logo\./i.test(item.name || ""));
  if (stored?.name) {
    return publicLogoUrl(supabase, `${folder}/${stored.name}`);
  }

  for (const ext of LOGO_EXTENSIONS) {
    const url = publicLogoUrl(supabase, `${folder}/logo.${ext}`);
    if (!url) continue;
    try {
      const response = await fetch(url, { method: "GET", mode: "cors", credentials: "omit" });
      if (response.ok) return url;
    } catch {
      /* The next extension may be the uploaded picture. */
    }
  }

  return "";
}

export async function fetchChoirBrand(supabase, userId) {
  if (!userId) return null;

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("choir_id, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile?.choir_id) return null;

  let name = "";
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

  if (!logoUrl) {
    logoUrl = await findStoredChoirLogo(supabase, profile.choir_id);
  }

  const { data: config } = await supabase
    .from("configuration")
    .select("logo_url, theme_color")
    .eq("user_id", userId)
    .maybeSingle();

  if (!logoUrl && config?.logo_url) {
    logoUrl = config.logo_url;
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
