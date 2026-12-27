// The first page: sign in with Google, or try the tool as a guest.
import { useEffect, useRef, useState } from "react";
import { loginAsGuest, loginWithGoogle, prepareLogin } from "../api.js";
import { LanguageButton, useLanguage } from "../language.jsx";

const GUESTS = [
  {
    id: 1,
    name: { de: "Experte", en: "Expert" },
    text: { de: "Gibt Wissen weiter, zum Beispiel vor der Rente", en: "Passes on knowledge, for example before retiring" },
  },
  {
    id: 2,
    name: { de: "Neu im Team", en: "New in the team" },
    text: { de: "Sucht Antworten und lernt", en: "Looks for answers and learns" },
  },
];

// Loads the small program from Google that draws the button. The password stays with Google.
function loadGoogle(language) {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts) return resolve(window.google.accounts.id);
    const script = document.createElement("script");
    script.src = `https://accounts.google.com/gsi/client?hl=${language}`;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = reject;
    document.head.append(script);
  });
}

function GoogleButton({ onLogin }) {
  const { language, t } = useLanguage();
  const box = useRef(null);
  const [state, setState] = useState("loading"); // "loading", "ready", "off" or "failed"
  const [tries, setTries] = useState(0); // every number of Python works only once

  useEffect(() => {
    let left = false;

    async function show() {
      const { googleClientId, nonce } = await prepareLogin();
      if (!googleClientId) return setState("off");
      const google = await loadGoogle(language);
      if (left) return;
      google.initialize({
        client_id: googleClientId,
        nonce,
        callback: ({ credential }) =>
          loginWithGoogle(credential).then(onLogin, () => {
            setState("failed");
            setTries((number) => number + 1);
          }),
      });
      box.current.replaceChildren();
      google.renderButton(box.current, {
        text: "continue_with",
        shape: "pill",
        size: "large",
        width: box.current.clientWidth,
        locale: language,
      });
      setState((old) => (old === "failed" ? old : "ready"));
    }

    show().catch(() => !left && setState("failed"));
    return () => {
      left = true;
    };
  }, [language, tries]);

  return (
    <div className="google">
      <div ref={box} />
      {state === "off" && (
        <p className="small">
          {t(
            "Die Google-Anmeldung ist noch nicht eingerichtet (GOOGLE_CLIENT_ID in .env).",
            "The Google login is not set up yet (GOOGLE_CLIENT_ID in .env)."
          )}
        </p>
      )}
      {state === "failed" && (
        <p className="warning" role="alert">
          {t("Die Anmeldung mit Google hat nicht geklappt. Bitte noch einmal versuchen.", "The Google login did not work. Please try again.")}
        </p>
      )}
    </div>
  );
}

export default function LoginPage({ onLogin }) {
  const { t } = useLanguage();
  const [failed, setFailed] = useState(false);

  return (
    <main className="login">
      <section className="login-card">
        <div className="login-top">
          <img src="/icon.svg" alt="" width="64" height="64" />
          <LanguageButton />
        </div>
        <h1>KnowledgeKeeper</h1>
        <p className="lead">{t("Damit das Wissen bleibt, wenn jemand geht.", "So that knowledge stays when somebody leaves.")}</p>

        <GoogleButton onLogin={onLogin} />

        <h2>{t("Oder als Gast ausprobieren", "Or try it as a guest")}</h2>
        {GUESTS.map(({ id, name, text }) => (
          <button key={id} className="guest" onClick={() => loginAsGuest(id).then(onLogin, () => setFailed(true))}>
            <strong>{t(name)}</strong>
            <span>{t(text)}</span>
          </button>
        ))}
        {failed && (
          <p className="warning">{t("Die App läuft nicht. Starten Sie KnowledgeKeeper noch einmal.", "The app is not running. Start KnowledgeKeeper again.")}</p>
        )}

        <p className="small">
          {t(
            "Ihre Fragen, Interviews und Lernergebnisse sehen nur Sie. Von Google speichern wir nur Ihren Namen.",
            "Only you can see your questions, interviews and results. From Google we only save your name."
          )}
        </p>
      </section>
    </main>
  );
}
