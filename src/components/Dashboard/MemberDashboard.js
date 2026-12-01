import React, { useState, useEffect } from "react";
import {
  User,
  Info as InfoIcon,
  Calendar,
  Music,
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
import InstallAppButton from "./components/InstallAppButton";
import { applyBrandTheme, DEFAULT_BRAND, readStoredBrand } from "../../utils/brandTheme";
import { applyChoirManifest } from "../../utils/pwa";

function MemberDashboard({ user: initialUser }) {
  const { t } = useTranslation();
  const [user, setUser] = useState(initialUser || null);
  const [loading, setLoading] = useState(!initialUser);
  const [activeSection, setActiveSection] = useState("inicio");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [themeColor] = useState(readStoredBrand());
  const navigate = useNavigate();

  useEffect(() => {
    applyBrandTheme(themeColor || DEFAULT_BRAND);
    applyChoirManifest({ name: "Coraxalia", themeColor: themeColor || DEFAULT_BRAND });
  }, [themeColor]);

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
        return;
      }

      setUser(data);
      setLoading(false);
    };

    fetchUser();
    window.addEventListener("profile-updated", fetchUser);
    return () => window.removeEventListener("profile-updated", fetchUser);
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
        return <Repertoire isAdmin={false} />;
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
    <div className="flex h-screen text-white coraxalia-app">
      {/* Sidebar */}
      <aside
        className={`relative fixed inset-y-0 left-0 z-10 flex flex-col transition-all duration-300 ${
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
          className={`flex items-center h-16 font-bold text-xl border-b border-white/20 ${
            sidebarWide ? "px-6" : "px-4 justify-center"
          }`}
        >
          {sidebarWide ? (
            <span>{t("memberDashboard.brand")}</span>
          ) : (
            <span className="text-lg">C</span>
          )}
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
          <InstallAppButton choirName="Coraxalia" collapsed={!sidebarWide} />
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
                  {user.role}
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
      <main
        className={`flex-1 p-4 md:p-6 overflow-auto bg-white text-gray-800 min-w-0 transition-all duration-300 ${
          sidebarWide ? "ml-64" : "ml-16"
        }`}
      >
        <SectionContent />
      </main>
    </div>
  );
}

export default MemberDashboard;
