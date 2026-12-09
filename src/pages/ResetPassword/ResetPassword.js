import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import { supabase } from "../../supabase/client";
import { resolvePostLoginRoute } from "../../utils/auth";

export default function ResetPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const markReady = (session) => {
      if (cancelled || !session) return;
      setReady(true);
      setChecking(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        markReady(session);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled) return;
      if (session) markReady(session);
      else setChecking(false);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password.length < 6) {
      Swal.fire({
        icon: "warning",
        title: t("login.resetTooShortTitle"),
        text: t("login.resetTooShortText"),
      });
      return;
    }
    if (password !== confirm) {
      Swal.fire({
        icon: "warning",
        title: t("login.resetMismatchTitle"),
        text: t("login.resetMismatchText"),
      });
      return;
    }

    setSaving(true);
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) {
      setSaving(false);
      Swal.fire({
        icon: "error",
        title: t("login.errorTitle"),
        text: error.message,
      });
      return;
    }

    const route = await resolvePostLoginRoute(supabase, data.user.id);
    navigate(route, { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-red-400 to-orange-400 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-md">
        <h2 className="text-3xl font-bold text-center text-red-600 mb-2">
          {t("login.resetTitle")}
        </h2>
        <p className="text-sm text-center text-gray-600 mb-6">
          {t("login.resetIntro")}
        </p>

        {checking ? (
          <p className="text-center text-gray-600">{t("login.resetChecking")}</p>
        ) : !ready ? (
          <div className="text-center">
            <p className="text-gray-700">{t("login.resetMissing")}</p>
            <Link to="/login" className="mt-4 inline-block text-orange-600 hover:underline">
              {t("login.title")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-gray-700 mb-2" htmlFor="new-password">
                {t("login.resetNewLabel")}
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2 pr-11 border rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-gray-700"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-gray-700 mb-2" htmlFor="confirm-password">
                {t("login.resetConfirmLabel")}
              </label>
              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                className="w-full px-4 py-2 border rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-red-500 hover:bg-orange-500 text-white py-2 rounded-xl disabled:opacity-60"
            >
              {t("login.resetButton")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
