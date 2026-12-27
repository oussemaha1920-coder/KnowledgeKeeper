// The frame of the website: who is signed in, and which page belongs to which address.
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Header from "./Header.jsx";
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
  // The browser remembers the guest until the tab is closed. Google login replaces this in step 3.
  const [user, setUser] = useState(() => users.find((u) => u.id === Number(sessionStorage.getItem("guest"))));
  const { pathname } = useLocation();

  // A new page starts at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  function login(newUser) {
    sessionStorage.setItem("guest", newUser.id);
    setUser(newUser);
  }

  function logout() {
    sessionStorage.removeItem("guest");
    setUser(undefined);
  }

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
