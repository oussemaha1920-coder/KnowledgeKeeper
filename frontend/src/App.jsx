// The frame of the website: who is signed in, and which page belongs to which address.
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Header from "./Header.jsx";
import { loadMe, login as loginToPython, logout as logoutFromPython } from "./api.js";
import { useBackend } from "./backend.jsx";
import { users } from "./data.js";
import { useLanguage } from "./language.jsx";
import DocumentPage from "./pages/DocumentPage.jsx";
import DocumentsPage from "./pages/DocumentsPage.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import InterviewPage from "./pages/InterviewPage.jsx";
import KnowledgePage from "./pages/KnowledgePage.jsx";
import LearningPage from "./pages/LearningPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import StartPage from "./pages/StartPage.jsx";

export default function App() {
  const { t } = useLanguage();
  const { mode, refresh } = useBackend();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false); // do we know who is signed in?
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Python remembers for 30 days who is signed in.
  // Without Python (example data) the browser remembers it until the tab is closed.
  useEffect(() => {
    async function findUser() {
      const local = Number(sessionStorage.getItem("guest"));
      let guest = local;
      if (mode === "live") {
        const me = await loadMe();
        guest = me?.guest;
        // Python was started after the login: sign in there too
        if (!me && local) guest = (await loginToPython(local)).guest;
        sessionStorage.removeItem("guest");
      }
      setUser((old) => users.find((item) => item.id === guest) || (mode === "live" ? null : old));
    }

    if (mode === "loading") return;
    findUser()
      .catch(() => refresh())
      .finally(() => setReady(true));
  }, [mode, refresh]);

  // A new page starts at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  async function login(newUser) {
    try {
      if (mode !== "live") throw new Error("offline");
      await loginToPython(newUser.id);
    } catch {
      sessionStorage.setItem("guest", newUser.id);
      if (mode === "live") refresh(); // Python stopped: change to the example data
    }
    setUser(newUser);
  }

  async function logout() {
    if (mode === "live") await logoutFromPython().catch(() => refresh());
    sessionStorage.removeItem("guest");
    flushSync(() => setUser(null)); // first really signed out, then change the page
    navigate("/", { replace: true }); // the next person starts on the start page
  }

  if (!ready) return null;
  if (!user) return <LoginPage onLogin={login} />;

  return (
    <div className="app" data-world={pathname.split("/")[1]}>
      <Header user={user} onLogout={logout} />
      <Routes>
        <Route path="/" element={<StartPage user={user} />} />
        <Route path="/interview" element={<InterviewPage user={user} />} />
        <Route path="/wissen" element={<KnowledgePage user={user} />} />
        <Route path="/lernen" element={<LearningPage user={user} />} />
        <Route path="/dokumente" element={<DocumentsPage user={user} />} />
        <Route path="/dokumente/:id" element={<DocumentPage user={user} />} />
        <Route path="/uebersicht" element={<HistoryPage user={user} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <p className="footnote">{t("Beispieldaten einer erfundenen Bäckerei", "Example data of an invented bakery")}</p>
    </div>
  );
}
