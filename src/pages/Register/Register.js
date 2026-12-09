import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import Swal from "sweetalert2";
import { supabase } from "../../supabase/client";
import { useTranslation } from "react-i18next";
import {
  applyChoirIntent,
  getChoirIntent,
  setChoirIntent,
} from "../../utils/choirIntent";
import { resolvePostLoginRoute } from "../../utils/auth";
function Register() {
  const { t } = useTranslation();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const intent = getChoirIntent();
  const choirName = searchParams.get("choir") || intent?.choirName || "";
  const role = searchParams.get("role") || intent?.role || "";

  useEffect(() => {
    if (choirName && role) {
      setChoirIntent({ choirName, role, createOwn: false });
    }
  }, [choirName, role]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);

    const cleanEmail = email.trim();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { username },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (signUpError) {
      setLoading(false);
      Swal.fire({
        icon: "error",
        title: t("register.errorRegistration"),
        text: signUpError.message,
      });
      return;
    }

    const user = data?.user;
    const hasSession = Boolean(data?.session);
    const createdAt = Date.parse(user?.created_at || "");
    const reusedAccount =
      Number.isFinite(createdAt) && Date.now() - createdAt > 2 * 60 * 1000;
    const alreadyRegistered =
      reusedAccount || (Array.isArray(user?.identities) && user.identities.length === 0);

    // A second registration does not replace the password saved on the first attempt.
    if (alreadyRegistered) {
      if (hasSession) await supabase.auth.signOut();
      setLoading(false);
      await Swal.fire({
        icon: "warning",
        title: t("register.existingAccountTitle"),
        text: t("register.existingAccountText"),
        confirmButtonText: t("register.goToLogin"),
        allowOutsideClick: false,
        customClass: { confirmButton: "my-swal-btn" },
      });
      const loginQuery =
        choirName && role
          ? `?choir=${encodeURIComponent(choirName)}&role=${role}`
          : "";
      navigate(`/login${loginQuery}`, { state: { email: cleanEmail }, replace: true });
      return;
    }

    // If email confirmation is off and we already have a session, create the profile now.
    if (user && hasSession) {
      await supabase.from("users").insert([
        { id: user.id, username, email: cleanEmail, role: null, choir_id: null },
      ]);
      const applied = await applyChoirIntent(supabase, user.id);
      const route = applied?.route || (await resolvePostLoginRoute(supabase, user.id));
      setLoading(false);
      navigate(route);
      return;
    }

    setLoading(false);

    await Swal.fire({
      icon: "info",
      title: t("register.confirmEmailTitle"),
      html: `
        <p>${t("register.confirmEmailText")}</p>
        <p class="mt-3 text-sm text-gray-600">${t("register.confirmEmailHint")}</p>
      `,
      confirmButtonText: t("register.goToLogin"),
      allowOutsideClick: false,
      customClass: {
        confirmButton: "my-swal-btn",
      },
    });

    const loginQuery =
      choirName && role
        ? `?choir=${encodeURIComponent(choirName)}&role=${role}`
        : "";

    navigate(`/login${loginQuery}`, {
      state: {
        emailConfirmationPending: true,
        email,
      },
      replace: true,
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-red-400 to-orange-400">
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-md">
        <h2 className="text-3xl font-bold text-center text-red-600 mb-6">
          {t("register.title")}
        </h2>

        {choirName && role && (
          <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800">
            <p>
              {role === "admin" ? t("choirs.admin") : t("choirs.member")}
              {" · "}
              <span className="font-semibold">{choirName}</span>
            </p>
          </div>
        )}

        <form onSubmit={handleRegister}>
          <div className="mb-4">
            <label className="block text-gray-700 mb-2">
              {t("register.usernameLabel")}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t("register.usernamePlaceholder")}
              required
              className="w-full px-4 py-2 border rounded-xl"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 mb-2">
              {t("register.emailLabel")}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("register.emailPlaceholder")}
              required
              className="w-full px-4 py-2 border rounded-xl"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 mb-2">
              {t("register.passwordLabel")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("register.passwordPlaceholder")}
                required
                className="w-full px-4 py-2 pr-11 border rounded-xl"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-gray-700"
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-500 hover:bg-orange-500 text-white py-2 rounded-xl disabled:opacity-60"
          >
            {t("register.button")}
          </button>

          <p className="text-sm text-center mt-4 text-gray-600">
            {t("register.alreadyAccount")}{" "}
            <Link
              to={
                choirName && role
                  ? `/login?choir=${encodeURIComponent(choirName)}&role=${role}`
                  : "/login"
              }
              className="text-orange-600 hover:underline"
            >
              {t("register.loginLink")}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Register;
