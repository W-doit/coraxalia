import React, { useState, useEffect } from "react";
import {
  User,
  Info as InfoIcon,
  Calendar,
  Music,
  Headphones,
  CreditCard,
  LogOut,
  Settings as SettingsIcon,
  Home,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { supabase } from "../../supabase/client";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import Profile from "./components/Profile/Profile";
import Concerts from "./components/Conciertos/Conciertos";
import ChoirInfo from "./components/info/ChoirInfo";
import HomeComponent from "./components/Inico/Inicio";
import Payments from "./components/pago/Pagos";
import Repertoire from "./components/Repertoire/Repertoire";
import Estudio from "./components/Estudio/Estudio";
import InstallAppButton from "./components/InstallAppButton";
import { applyBrandTheme, DEFAULT_BRAND, readStoredBrand } from "../../utils/brandTheme";
import { applyChoirManifest } from "../../utils/pwa";
import { fetchChoirBrand } from "../../utils/choirBrand";
import { DATA_REFRESH_EVENT } from "../../utils/offlineData";
import { syncAppData } from "../../utils/syncAppData";
import ConnectionStatus from "./components/ConnectionStatus";
import LanguageSwitch from "./components/LanguageSwitch";
import AppNotices from "./components/AppNotices";

function MemberDashboard({ user: initialUser }) {
  const { t } = useTranslation();
  const [user, setUser] = useState(initialUser || null);
  const [loading, setLoading] = useState(!initialUser);
  const [activeSection, setActiveSection] = useState("inicio");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [themeColor] = useState(readStoredBrand());
  const [choirName, setChoirName] = useState("");
  const [choirLogo, setChoirLogo] = useState("");
  const [brandReady, setBrandReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!brandReady) return;
    applyBrandTheme(themeColor || DEFAULT_BRAND);
    applyChoirManifest({
      name: choirName,
      themeColor: themeColor || DEFAULT_BRAND,
      logoUrl: choirLogo,
    });
  }, [brandReady, themeColor, choirName, choirLogo]);

  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const currentUser = session?.user;
      if (!currentUser) {
        navigate("/login");
        return;
      }

      const { data, error } = await supabase
        .from("users")
        .select("id, username, role, choir_id, image_url, nombre")
        .eq("id", currentUser.id)
        .single();

      if (error) {
        console.error("Failed to load user metadata:", error.message);
        setLoading(false);
        return;
      }

      if (data?.role === "admin" && data?.choir_id) {
        navigate("/dashboard/admin");
        return;
      }
      if (!data?.choir_id) {
        navigate("/choose-choir");
        return;
      }

      setUser(data);

      const brand = await fetchChoirBrand(supabase, currentUser.id);
      if (brand) {
        setChoirName(brand.name || "");
        setChoirLogo(brand.logoUrl || "");
      }
      setBrandReady(true);
      setLoading(false);
    };

    fetchUser();
    syncAppData(supabase);
    const refresh = () => {
      fetchUser();
      syncAppData(supabase);
    };
    window.addEventListener("profile-updated", refresh);
    window.addEventListener("choir-logo-updated", refresh);
    window.addEventListener(DATA_REFRESH_EVENT, refresh);
    return () => {
      window.removeEventListener("profile-updated", refresh);
      window.removeEventListener("choir-logo-updated", refresh);
      window.removeEventListener(DATA_REFRESH_EVENT, refresh);
    };
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const navItems = [
    { title: t("memberDashboard.nav.home"), id: "inicio", icon: Home, roles: ["member", "director", "admin"] },
    { title: t("memberDashboard.nav.profile"), id: "perfil", icon: User, roles: ["member", "director", "admin"] },
    { title: t("memberDashboard.nav.choirInfo"), id: "info", icon: InfoIcon, roles: ["member", "director", "admin"] },
    { title: t("memberDashboard.nav.concerts"), id: "conciertos", icon: Calendar, roles: ["member", "director", "admin"] },
    { title: t("memberDashboard.nav.repertoire"), id: "repertorio", icon: Music, roles: ["member", "director", "admin"] },
    { title: t("memberDashboard.nav.study"), id: "estudio", icon: Headphones, roles: ["member", "director", "admin"] },
    { title: t("memberDashboard.nav.payments"), id: "pagos", icon: CreditCard, roles: ["member", "director", "admin"] },
    { title: t("memberDashboard.nav.settings"), id: "configuracion", icon: SettingsIcon, roles: ["admin"] },
  ];

  const filteredNavItems = navItems.filter((item) => item.roles.includes(user?.role));

  const SectionContent = () => {
    switch (activeSection) {
      case "inicio":
        return <HomeComponent />;
      case "perfil":
        return <Profile />;
      case "info":
        return <ChoirInfo />;
      case "conciertos":
        return <Concerts />;
      case "repertorio":
        return (
          <Repertoire
            isAdmin={user?.role === "admin" || user?.role === "director"}
          />
        );
      case "estudio":
        return <Estudio />;
      case "pagos":
        return <Payments comingSoon />;
      default:
        return <Concerts />;
    }
  };

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
        {t("memberDashboard.loading")}
      </div>
    );
  }

  const sidebarStyle = {
    background: `linear-gradient(to bottom, ${themeColor}, ${themeColor}cc)`,
  };

  const sidebarWide = !sidebarCollapsed;

  return (
    <div className="flex h-screen overflow-hidden text-white coraxalia-app">
      {/* Sidebar */}
      <aside
        className={`relative z-10 flex h-full shrink-0 flex-col transition-all duration-300 ${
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

        {/* Logo */}
        <div
          className={`flex items-center h-16 gap-3 font-bold text-xl border-b border-white/20 ${
            sidebarWide ? "px-6" : "px-2 justify-center"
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

        {/* Navigation */}
        <nav
          className={`flex-1 overflow-y-auto py-4 ${
            sidebarWide ? "px-4" : "px-2"
          }`}
        >
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                title={item.title}
                className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg mb-1 text-left transition-colors ${
                  sidebarWide ? "justify-start" : "justify-center"
                } ${
                  isActive
                    ? "bg-white/30 font-semibold"
                    : "text-white/90 hover:bg-white/20"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {sidebarWide && <span>{item.title}</span>}
              </button>
            );
          })}
        </nav>

        <div
          className={`border-t border-white/20 space-y-3 shrink-0 bg-black/10 ${
            sidebarWide ? "p-4" : "p-2"
          }`}
        >
          <LanguageSwitch collapsed={!sidebarWide} />
          <ConnectionStatus collapsed={!sidebarWide} />
          <InstallAppButton choirName={choirName} collapsed={!sidebarWide} />
          <div
            className={`flex items-center gap-3 ${
              sidebarWide ? "" : "justify-center"
            }`}
          >
            <div className="flex-shrink-0 rounded-full bg-white/30 w-10 h-10 flex items-center justify-center text-white font-bold text-lg overflow-hidden">
              {user.image_url ? (
                <img
                  src={user.image_url}
                  alt={user.nombre || user.username || "Avatar"}
                  className="w-10 h-10 object-cover rounded-full"
                />
              ) : (
                (user.nombre || user.username || "U").charAt(0).toUpperCase()
              )}
            </div>
            {sidebarWide && (
              <div className="flex flex-col overflow-hidden">
                <span className="truncate font-semibold">
                  {user.nombre || user.username}
                </span>
                <span className="truncate text-sm text-white/80">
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
            <button
              onClick={handleSignOut}
              aria-label={t("memberDashboard.logout")}
              className={`p-2 rounded hover:bg-white/20 transition ${
                sidebarWide ? "ml-auto" : ""
              }`}
            >
              <LogOut className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      </aside>

      {/* Content Area */}
      <main className="min-w-0 flex-1 overflow-auto bg-white pl-3 text-gray-800">
        <AppNotices
          activeSection={activeSection}
          onOpenProfile={() => setActiveSection("perfil")}
          onOpenConcerts={() => setActiveSection("conciertos")}
          onOpenScores={() => setActiveSection("repertorio")}
        />
        {SectionContent()}
      </main>
    </div>
  );
}

export default MemberDashboard;
