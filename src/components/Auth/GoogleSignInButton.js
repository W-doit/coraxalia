import React from "react";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import { supabase } from "../../supabase/client";
import { signInWithGoogle } from "../../utils/auth";

function GoogleIcon({ className = "h-5 w-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.9 2.3 2.8 6.4 2.8 11.5S6.9 20.7 12 20.7c6.9 0 9.1-4.8 9.1-7.3 0-.5 0-.8-.1-1.2H12z"
      />
      <path
        fill="#34A853"
        d="M3.9 7.7l3.2 2.3C8 7.6 9.8 6.3 12 6.3c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 8.3 2.3 5.1 4.4 3.9 7.7z"
      />
      <path
        fill="#4A90E2"
        d="M12 20.7c2.5 0 4.6-.8 6.1-2.2l-3-2.4c-.8.6-1.9 1-3.1 1-3.9 0-5.3-2.6-5.5-3.9l-3.2 2.5C5.1 18.6 8.3 20.7 12 20.7z"
      />
      <path
        fill="#FBBC05"
        d="M21.1 12.2c0-.5 0-.8-.1-1.2H12v3.9h5.5c-.3 1.3-1.2 2.4-2.4 3.1l3 2.4c1.8-1.6 2.9-4 2.9-7.1-.1-.4-.1-.7-.1-1.1z"
      />
    </svg>
  );
}

export default function GoogleSignInButton({ disabled = false }) {
  const { t } = useTranslation();
  const [loading, setLoading] = React.useState(false);

  const handleClick = async () => {
    setLoading(true);
    const { error } = await signInWithGoogle(supabase);
    if (error) {
      setLoading(false);
      Swal.fire({
        icon: "error",
        title: t("login.errorTitle"),
        text: error.message,
      });
    }
    // On success the browser redirects to Google / Supabase
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || loading}
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
    >
      <GoogleIcon />
      <span>{loading ? t("login.googleLoading") : t("login.googleButton")}</span>
    </button>
  );
}
