// The bar at the top: logo, menu (not on the start page) and the signed-in person.
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LanguageButton, useLanguage } from "./language.jsx";

// address, German name, English name
const PAGES = [
  ["/", "Start", "Start"],
  ["/interview", "Interview", "Interview"],
  ["/wissen", "Wissen", "Knowledge"],
  ["/lernen", "Lernen", "Learning"],
  ["/dokumente", "Dokumente", "Documents"],
];

export default function Header({ user, onLogout }) {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <header className="header">
      <div className="header-side">
        <Link to="/" className="brand">
          <img src="/icon.svg" alt="" width="38" height="38" />
          KnowledgeKeeper
        </Link>
      </div>

      {pathname !== "/" && (
        <nav className="menu" aria-label={t("Hauptmenü", "Main menu")}>
          {PAGES.map(([address, german, english]) => (
            <NavLink key={address} to={address} end={address === "/"}>
              {t(german, english)}
            </NavLink>
          ))}
        </nav>
      )}

      <div className="header-side header-user">
        <LanguageButton />
        <span className="avatar" role="img" aria-label={`${t("Angemeldet als", "Signed in as")} ${user.name}`}>
          {user.initials}
        </span>
        <button
          className="link-button"
          onClick={() => {
            navigate("/");
            onLogout();
          }}
        >
          {t("Abmelden", "Sign out")}
        </button>
      </div>
    </header>
  );
}
