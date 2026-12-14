import { applyChoirIntent } from "./choirIntent";

export const PASSWORD_RECOVERY_KEY = "coraxalia_password_recovery";

export function getAuthRedirectUrl(path = "/auth/callback") {
  const origin = window.location.origin;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function ensureUserProfile(supabase, user) {
  const { data: existing } = await supabase
    .from("users")
    .select("id, role, choir_id")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) return existing;

  const username =
    user.user_metadata?.username ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "user";

  const { data: created, error } = await supabase
    .from("users")
    .insert([
      {
        id: user.id,
        username,
        email: user.email,
        role: null,
        choir_id: null,
      },
    ])
    .select("id, role, choir_id")
    .single();

  if (error) {
    console.error("Profile create error:", error);
    return null;
  }

  return created;
}

export async function resolvePostLoginRoute(supabase, userId) {
  const applied = await applyChoirIntent(supabase, userId);
  if (applied?.route) return applied.route;

  const { data: userData } = await supabase
    .from("users")
    .select("role, choir_id")
    .eq("id", userId)
    .maybeSingle();

  if (userData?.role === "admin" && userData?.choir_id) {
    return "/dashboard/admin";
  }
  if (
    (userData?.role === "member" || userData?.role === "director") &&
    userData?.choir_id
  ) {
    return "/dashboard/member";
  }
  return "/choose-choir";
}

export async function signInWithGoogle(supabase) {
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: getAuthRedirectUrl("/auth/callback"),
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });
}
