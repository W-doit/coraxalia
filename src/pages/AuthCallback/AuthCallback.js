import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "../../supabase/client";
import { ensureUserProfile, resolvePostLoginRoute } from "../../utils/auth";

export default function AuthCallback() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [message, setMessage] = useState(t("login.googleLoading"));
  const handled = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let timeoutId;

    const finish = async (session) => {
      if (handled.current || cancelled) return;
      handled.current = true;

      if (!session?.user) {
        setMessage(t("login.googleFailed"));
        navigate("/login", { replace: true });
        return;
      }

      await ensureUserProfile(supabase, session.user);
      const route = await resolvePostLoginRoute(supabase, session.user.id);
      if (!cancelled) navigate(route, { replace: true });
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        finish(session);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        finish(session);
        return;
      }
      // Wait for PKCE exchange; then fail soft
      timeoutId = window.setTimeout(() => {
        if (!handled.current) {
          finish(null);
        }
      }, 8000);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [navigate, t]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-red-400 to-orange-400 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-md">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-orange-400 border-t-transparent" />
        <p className="text-gray-700">{message}</p>
      </div>
    </div>
  );
}
