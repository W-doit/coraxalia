import { useEffect } from "react";
import { Login, Register, Home, JoinChoir, ChooseChoir, CreateChoir, AppEntry, AuthCallback, ResetPassword } from "./pages";
import AdminDashboard from "./components/Dashboard/AdminDashboard";
import MemberDashboard from "./components/Dashboard/MemberDashboard";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { applyNotaeBranding } from "./utils/pwa";

function SiteBranding() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isChoirApp =
      pathname.startsWith("/dashboard") || pathname === "/app";
    if (!isChoirApp) applyNotaeBranding();
  }, [pathname]);

  return null;
}

function App() {
  return (
    <Router>
      <SiteBranding />
      <Routes>
        {/* Public / Notae landing */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/join-choir" element={<JoinChoir />} />
        <Route path="/choose-choir" element={<ChooseChoir />} />
        <Route path="/create-choir" element={<CreateChoir />} />

        {/* PWA entry → choir dashboard (not landing) */}
        <Route path="/app" element={<AppEntry />} />

        {/* Choir app */}
        <Route path="/dashboard/admin" element={<AdminDashboard />} />
        <Route path="/dashboard/member" element={<MemberDashboard />} />

        <Route path="*" element={<h1>Page Not Found</h1>} />
      </Routes>
    </Router>
  );
}

export default App;