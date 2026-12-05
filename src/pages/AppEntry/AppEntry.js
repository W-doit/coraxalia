import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../supabase/client";
import { fetchChoirBrand } from "../../utils/choirBrand";
import { syncAppData } from "../../utils/syncAppData";
import { applyChoirManifest } from "../../utils/pwa";

/**
 * PWA entry point: opens the choir dashboard, never the Notae landing page.
 */
export default function AppEntry() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Abriendo Coraxalia...");

  useEffect(() => {
    let cancelled = false;

    const go = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        if (!cancelled) navigate("/login?from=pwa", { replace: true });
        return;
      }

      syncAppData(supabase);
      const brand = await fetchChoirBrand(supabase, session.user.id);
      if (brand) {
        await applyChoirManifest({
          name: brand.name,
          logoUrl: brand.logoUrl,
          themeColor: brand.themeColor || "#f97316",
        });
        if (!cancelled) setMessage(`Abriendo ${brand.name}...`);
      }

      const { data: profile, error } = await supabase
        .from("users")
        .select("role, choir_id")
        .eq("id", session.user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error(error);
        setMessage("No se pudo cargar tu perfil.");
        return;
      }

      if (profile?.role === "admin" && profile?.choir_id) {
        navigate("/dashboard/admin", { replace: true });
        return;
      }

      if (profile?.role === "member" && profile?.choir_id) {
        navigate("/dashboard/member", { replace: true });
        return;
      }

      navigate("/choose-choir", { replace: true });
    };

    go();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-orange-50 text-orange-950">
      <p className="text-lg font-medium">{message}</p>
    </div>
  );
}
