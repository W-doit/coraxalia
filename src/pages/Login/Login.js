import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import Swal from "sweetalert2";
import { supabase } from "../../supabase/client";
import { useTranslation } from "react-i18next";
import {
  getChoirIntent,
  setChoirIntent,
} from "../../utils/choirIntent";
import {
  ensureUserProfile,
  getAuthRedirectUrl,
  PASSWORD_RECOVERY_KEY,
  resolvePostLoginRoute,
} from "../../utils/auth";

function Login() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pendingEmail = location.state?.email || "";
  const showConfirmNotice = Boolean(location.state?.emailConfirmationPending);

  const [email, setEmail] = useState(pendingEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const intent = getChoirIntent();
  const choirName =
    searchParams.get("choir") || intent?.choirName || "";
  const role = searchParams.get("role") || intent?.role || "";

  useEffect(() => {
    if (choirName && role) {
      setChoirIntent({ choirName, role, createOwn: false });
    }
  }, [choirName, role]);

  const routeAfterLogin = async (user) => {
    await ensureUserProfile(supabase, user);
    const route = await resolvePostLoginRoute(supabase, user.id);
    navigate(route);
  };

  const handlerLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setLoading(false);
      const needsConfirm =
        /email not confirmed/i.test(error.message) ||
        error.code === "email_not_confirmed";
      const invalidCredentials =
        error.code === "invalid_credentials" ||
        /invalid login credentials/i.test(error.message || "");

      Swal.fire({
        icon: needsConfirm ? "info" : "error",
        title: needsConfirm
          ? t("login.emailNotConfirmedTitle")
          : t("login.errorTitle"),
        text: needsConfirm
          ? t("login.emailNotConfirmedText")
          : invalidCredentials
            ? t("login.invalidCredentials")
            : error.message,
      });
      return;
    }

    sessionStorage.removeItem(PASSWORD_RECOVERY_KEY);
    await routeAfterLogin(data.user);
    setLoading(false);

    Swal.fire({
      icon: "success",
      title: t("login.successTitle"),
      showConfirmButton: false,
      timer: 1500,
    });
  };

  const handleForgot = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      Swal.fire({
        icon: "info",
        title: t("login.forgotNeedEmailTitle"),
        text: t("login.forgotNeedEmailText"),
      });
      return;
    }

    setLoading(true);
    sessionStorage.setItem(PASSWORD_RECOVERY_KEY, "1");
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: getAuthRedirectUrl("/auth/callback"),
    });
    setLoading(false);

    if (error) {
      sessionStorage.removeItem(PASSWORD_RECOVERY_KEY);
      const rateLimited =
        error.code === "over_email_send_rate_limit" ||
        /rate limit/i.test(error.message || "");
      Swal.fire({
        icon: "error",
        title: t("login.errorTitle"),
        text: rateLimited ? t("login.resetRateLimit") : error.message,
      });
      return;
    }

    setResetSent(true);
  };

  const registerLink = choirName && role
    ? `/register?choir=${encodeURIComponent(choirName)}&role=${role}`
    : "/register";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-red-400 to-orange-400">
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-md">
        <h2 className="text-3xl font-bold text-center text-red-600 mb-6">
          {t("login.title")}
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

        {showConfirmNotice && (
          <div className="mb-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900">
            <p className="font-semibold">{t("login.confirmPendingTitle")}</p>
            <p className="mt-1">{t("login.confirmPendingText")}</p>
          </div>
        )}

        <form onSubmit={handlerLogin}>
          <div className="mb-4">
            <label className="block text-gray-700 mb-2">
              {t("login.emailLabel")}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("login.emailPlaceholder")}
              required
              className="w-full px-4 py-2 border rounded-xl"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 mb-2">
              {t("login.passwordLabel")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("login.passwordPlaceholder")}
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
            <button
              type="button"
              onClick={handleForgot}
              disabled={loading}
              className="mt-2 text-sm text-orange-600 hover:underline disabled:opacity-60"
            >
              {t("login.forgot")}
            </button>
            {resetSent && (
              <p className="mt-2 text-sm text-gray-600">{t("login.resetSent")}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-500 hover:bg-orange-500 text-white py-2 rounded-xl disabled:opacity-60"
          >
            {t("login.button")}
          </button>

          <p className="text-sm text-center mt-4 text-gray-600">
            {t("login.noAccount")}{" "}
            <Link to={registerLink} className="text-orange-600 hover:underline">
              {t("login.registerLink")}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
