// The frame of the website: who is signed in, and which page belongs to which address.
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Header from "./Header.jsx";
import { loadMe, logout as logoutFromPython } from "./api.js";
import { useBackend } from "./backend.jsx";
import DocumentPage from "./pages/DocumentPage.jsx";
import DocumentsPage from "./pages/DocumentsPage.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import InterviewPage from "./pages/InterviewPage.jsx";
import KnowledgePage from "./pages/KnowledgePage.jsx";
import LearningPage from "./pages/LearningPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import OfflinePage from "./pages/OfflinePage.jsx";
import StartPage from "./pages/StartPage.jsx";

export default function App() {
  const { mode, refresh } = useBackend();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false); // do we know who is signed in?
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Python remembers for 30 days who is signed in
  useEffect(() => {
    if (mode !== "live") return;
    loadMe()
      .then(setUser, () => {})
      .finally(() => setReady(true));
  }, [mode]);

  // A new page starts at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  async function login(person) {
    await refresh(); // Python only shows the rules to somebody who is signed in
    setUser(person);
  }

  async function logout() {
    await logoutFromPython().catch(() => {});
    flushSync(() => setUser(null)); // first really signed out, then change the page
    navigate("/", { replace: true }); // the next person starts on the start page
  }

  if (mode === "offline") return <OfflinePage />;
  if (!ready) return null;
  if (!user) return <LoginPage onLogin={login} />;

  return (
    <div className="app" data-world={pathname.split("/")[1]}>
      <Header user={user} onLogout={logout} />
      <Routes>
        <Route path="/" element={<StartPage user={user} />} />
        <Route path="/interview" element={<InterviewPage />} />
        <Route path="/wissen" element={<KnowledgePage user={user} />} />
        <Route path="/lernen" element={<LearningPage user={user} />} />
        <Route path="/dokumente" element={<DocumentsPage />} />
        <Route path="/dokumente/:id" element={<DocumentPage user={user} />} />
        <Route path="/uebersicht" element={<HistoryPage user={user} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
