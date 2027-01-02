import React, { useEffect, useState } from "react";
import {
  LogOut,
  User,
  Info as InfoIcon,
  Calendar,
  Music,
  Headphones,
  CreditCard,
  Settings as SettingsIcon,
  Users,
  Home,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../supabase/client";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";

import Profile from "./components/Profile/Profile";
import Concerts from "./components/Conciertos/Conciertos";
import ChoirInfo from "./components/info/ChoirInfo";
import HomeComponent from "./components/Inico/Inicio";
import Payments from "./components/pago/Pagos";
import Members from "./components/Members/Members";
import Repertoire from "./components/Repertoire/Repertoire";
import Estudio from "./components/Estudio/Estudio";
import SettingsComponent from "./components/Settings/SettingsComponent";
import InstallAppButton from "./components/InstallAppButton";
import { applyBrandTheme, DEFAULT_BRAND, readStoredBrand } from "../../utils/brandTheme";
import { applyChoirManifest } from "../../utils/pwa";
import { fetchChoirBrand } from "../../utils/choirBrand";
import { DATA_REFRESH_EVENT } from "../../utils/offlineData";
import { syncAppData } from "../../utils/syncAppData";
import ConnectionStatus from "./components/ConnectionStatus";
import AppNotices from "./components/AppNotices";
import LanguageSwitch from "./components/LanguageSwitch";

export default function AdminDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [activeComponent, setActiveComponent] = useState("home");
  const [user, setUser] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [themeColor, setThemeColor] = useState(readStoredBrand());
  const [choirName, setChoirName] = useState("");
  const [choirLogo, setChoirLogo] = useState("");
  const [brandReady, setBrandReady] = useState(false);

  useEffect(() => {
    if (!brandReady) return;
    applyBrandTheme(themeColor || DEFAULT_BRAND);
    applyChoirManifest({
      name: choirName,
      themeColor: themeColor || DEFAULT_BRAND,
      logoUrl: choirLogo,
    });
  }, [brandReady, themeColor, choirName, choirLogo]);

  const navItems = [
    { title: t("adminDashboard.nav.home"), icon: <Home size={18} />, key: "home" },
    { title: t("adminDashboard.nav.profile"), icon: <User size={18} />, key: "profile" },
    { title: t("adminDashboard.nav.choirInfo"), icon: <InfoIcon size={18} />, key: "info" },
    { title: t("adminDashboard.nav.concerts"), icon: <Calendar size={18} />, key: "concerts" },
    { title: t("adminDashboard.nav.repertoire"), icon: <Music size={18} />, key: "repertoire" },
    { title: t("adminDashboard.nav.study"), icon: <Headphones size={18} />, key: "study" },
    { title: t("adminDashboard.nav.payments"), icon: <CreditCard size={18} />, key: "payments" },
    { title: t("adminDashboard.nav.members"), icon: <Users size={18} />, key: "members" },
    { title: t("adminDashboard.nav.settings"), icon: <SettingsIcon size={18} />, key: "settings" },
  ];

  /** ---------------------------
   * Load user + config on mount
   ---------------------------- */
  useEffect(() => {
   const load = async () => {
  const { data: auth } = await supabase.auth.getSession();
  const loggedUser = auth?.session?.user;

  if (!loggedUser) return navigate("/login");

  const { data: userData } = await supabase
    .from("users")
    .select("id, username, role, choir_id, image_url, nombre")
    .eq("id", loggedUser.id)
    .single();

  if (
    (userData?.role !== "admin" && userData?.role !== "director") ||
    !userData?.choir_id
  ) {
    navigate(userData?.choir_id ? "/dashboard/member" : "/choose-choir");
    return;
  }

  setUser(userData);

  // Fetch configuration
  let { data: config } = await supabase
    .from("configuration")
    .select("*")
    .eq("user_id", loggedUser.id)
    .maybeSingle();   // ✅ prevents hard errors

  // If missing → create default row
  if (!config) {
    const { data: newConfig } = await supabase
      .from("configuration")
      .insert([
        {
          user_id: loggedUser.id,
          theme_color: "#f97316",
          logo_url: ""
        }
      ])
      .select()
      .single();

    config = newConfig || { theme_color: "#f97316", logo_url: "" };  // ✅ guaranteed fallback
  }

  // Always safe now
  const finalColor = config?.theme_color || "#f97316";

  setThemeColor(finalColor);
  localStorage.setItem("theme_color", finalColor);

  const brand = await fetchChoirBrand(supabase, loggedUser.id);
  if (brand) {
    setChoirName(brand.name || "");
    setChoirLogo(brand.logoUrl || "");
  }
  setBrandReady(true);
};

    load();
    syncAppData(supabase);

    const refresh = () => {
      load();
      syncAppData(supabase);
    };
    window.addEventListener("config-updated", refresh);
    window.addEventListener("choir-logo-updated", refresh);
    window.addEventListener("profile-updated", refresh);
    window.addEventListener(DATA_REFRESH_EVENT, refresh);
    return () => {
      window.removeEventListener("config-updated", refresh);
      window.removeEventListener("choir-logo-updated", refresh);
      window.removeEventListener("profile-updated", refresh);
      window.removeEventListener(DATA_REFRESH_EVENT, refresh);
    };
  }, [navigate]);

  /** ---------------------------
   * Real-time updates
   ---------------------------- */
  useEffect(() => {
    const setupSubscription = async () => {
      const { data: auth } = await supabase.auth.getUser();
      const loggedUser = auth?.user;
      if (!loggedUser) return;

      const channel = supabase
        .channel("configuration-watch")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "configuration",
            filter: `user_id=eq.${loggedUser.id}`,
          },
          (payload) => {
            const color = payload.new?.theme_color;
            if (color) {
              setThemeColor(color);
              applyBrandTheme(color);
            }
          }
        )
        .subscribe();

      return () => supabase.removeChannel(channel);
    };

    setupSubscription();
  }, []);

  /** ---------------------------
   * Logout
   ---------------------------- */
  const handleLogout = async () => {
    await supabase.auth.signOut();
    Swal.fire({ icon: "success", title: t("adminDashboard.logoutSuccess"), timer: 1500 });
    navigate("/");
  };

  const sidebarStyle = {
    background: `linear-gradient(to bottom, ${themeColor}, ${themeColor}cc)`,
    transition: "background 0.5s ease",
  };

  const renderActiveComponent = () => {
    switch (activeComponent) {
      case "home": return <HomeComponent />;
      case "profile": return <Profile />;
      case "info": return <ChoirInfo />;
      case "concerts": return <Concerts />;
      case "repertoire": return <Repertoire isAdmin={true} />;
      case "study": return <Estudio />;
      case "payments": return <Payments />;
      case "members": return <Members />;
      case "settings": return <SettingsComponent user={user} setThemeColor={setThemeColor} />;
      default: return <div>{t("adminDashboard.components.notFound")}</div>;
    }
  };

  const sidebarWide = !sidebarCollapsed;

  return (
    <div className="flex h-screen overflow-hidden coraxalia-app">
      {/* Sidebar */}
      <div
        className={`text-white flex flex-col relative h-full shrink-0 z-10 transition-all duration-300 ${
          sidebarWide ? "w-64" : "w-16"
        }`}
        style={sidebarStyle}
      >
        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          className="absolute -right-3 top-20 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-white/30 bg-white text-gray-700 shadow hover:bg-gray-50"
          aria-label={sidebarCollapsed ? "Expandir menú" : "Colapsar menú"}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        <div
          className={`font-bold border-b border-white/20 shrink-0 flex items-center gap-3 ${
            sidebarWide
              ? "text-2xl px-6 py-4"
              : "text-lg px-2 py-4 justify-center"
          }`}
        >
          {choirLogo ? (
            <img
              src={choirLogo}
              alt=""
              className="h-9 w-9 rounded-full object-cover bg-white shrink-0"
            />
          ) : null}
          {sidebarWide && <span className="truncate">{choirName}</span>}
        </div>

        {user && (
          <div
            className={`flex items-center gap-3 border-b border-white/20 shrink-0 ${
              sidebarWide ? "px-4 py-4" : "px-2 py-4 justify-center"
            }`}
          >
            <div className="rounded-full bg-white/30 w-10 h-10 flex items-center justify-center overflow-hidden shrink-0">
              {user.image_url ? (
                <img
                  src={user.image_url}
                  alt={user.nombre || user.username || "Avatar"}
                  className="w-10 h-10 object-cover rounded-full"
                />
              ) : (
                <span className="text-white font-bold text-lg">
                  {(user.nombre || user.username || "?").charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            {sidebarWide && (
              <div className="flex flex-col overflow-hidden">
                <span className="truncate font-semibold">
                  {user.nombre || user.username}
                </span>
                <span className="truncate text-sm text-white/70">
                  {t(
                    user.role === "admin"
                      ? "register.roleAdmin"
                      : user.role === "director"
                        ? "register.roleDirector"
                        : "register.roleMember"
                  )}
                </span>
              </div>
            )}
          </div>
        )}

        <nav className="flex-1 overflow-y-auto py-4 space-y-2 min-h-0">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveComponent(item.key)}
              title={item.title}
              className={`w-full flex items-center gap-2 py-2 rounded-lg hover:bg-white/20 transition ${
                sidebarWide
                  ? "justify-start px-4"
                  : "justify-center px-2"
              } ${activeComponent === item.key ? "bg-white/30" : ""}`}
            >
              {item.icon}
              {sidebarWide && <span>{item.title}</span>}
            </button>
          ))}
        </nav>

        <div
          className={`py-3 border-t border-white/20 space-y-2 shrink-0 bg-black/10 ${
            sidebarWide ? "px-4" : "px-2"
          }`}
        >
          <LanguageSwitch collapsed={!sidebarWide} />
          <ConnectionStatus collapsed={!sidebarWide} />
          <InstallAppButton
            choirName={choirName}
            collapsed={!sidebarWide}
          />
          <button
            onClick={handleLogout}
            title={t("adminDashboard.logout")}
            className={`w-full flex items-center gap-2 py-2 rounded-lg hover:bg-white/20 transition ${
              sidebarWide ? "justify-start px-4" : "justify-center px-2"
            }`}
          >
            <LogOut size={18} />
            {sidebarWide && <span>{t("adminDashboard.logout")}</span>}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="min-w-0 flex-1 overflow-auto bg-gray-50 pl-3">
        <AppNotices
          activeSection={activeComponent}
          onOpenProfile={() => setActiveComponent("profile")}
          onOpenConcerts={() => setActiveComponent("concerts")}
          onOpenScores={() => setActiveComponent("repertoire")}
        />
        {renderActiveComponent()}
      </div>
    </div>
  );
}
