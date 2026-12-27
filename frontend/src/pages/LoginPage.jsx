// The first page. Guests choose a role, Google login follows in step 3.
import { users } from "../data.js";
import { LanguageButton, useLanguage } from "../language.jsx";

export default function LoginPage({ onLogin }) {
  const { t } = useLanguage();

  return (
    <main className="login">
      <section className="login-card">
        <div className="login-top">
          <img src="/icon.svg" alt="" width="64" height="64" />
          <LanguageButton />
        </div>
        <h1>KnowledgeKeeper</h1>
        <p className="lead">{t("Damit das Wissen bleibt, wenn jemand geht.", "So that knowledge stays when somebody leaves.")}</p>

        <button className="button button-wide" disabled>
          {t("Mit Google fortfahren (folgt bald)", "Continue with Google (coming soon)")}
        </button>

        <h2>{t("Als Gast ausprobieren", "Try it as a guest")}</h2>
        {users.map((user) => (
          <button key={user.id} className="guest" onClick={() => onLogin(user)}>
            <strong>{user.name}</strong>
            <span>{t(user.role)}</span>
          </button>
        ))}

        <p className="small">
          {t(
            "Ihre Fragen, Interviews und Lernergebnisse sehen nur Sie.",
            "Only you can see your questions, interviews and results."
          )}
        </p>
      </section>
    </main>
  );
}
