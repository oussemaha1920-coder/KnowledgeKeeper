// The page "Wissen". It only shows a search field: the tool knows everything, but people see what they ask for.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Answer from "../Answer.jsx";
import { useBackend } from "../backend.jsx";
import { useLanguage } from "../language.jsx";
import Rule from "../Rule.jsx";
import { findRules } from "../search.js";
import SearchForm from "../SearchForm.jsx";
import Topics from "../Topics.jsx";

// The page is empty until somebody types. Then the best rules appear at once, without AI.
function QuickResults({ typed }) {
  const { t } = useLanguage();
  const { rules } = useBackend();
  const found = findRules(rules, typed);

  if (found.length === 0) return null;
  return (
    <section className="card list-card quick">
      <ul className="rules live-rules">
        {found.map((rule) => (
          <Rule key={rule.id} rule={rule} />
        ))}
      </ul>
      <p className="small">{t("Mit Enter antwortet die KI.", "Press Enter and the AI answers.")}</p>
    </section>
  );
}

export default function KnowledgePage({ user }) {
  const { t } = useLanguage();
  const { state, key } = useLocation(); // the question travels with the page change
  const navigate = useNavigate();
  // After signing out, the "back" button must not show the question of somebody else
  const question = state?.owner && state.owner !== user.id ? undefined : state?.question;
  const { rules, refresh } = useBackend();
  const [typed, setTyped] = useState("");
  const [showAll, setShowAll] = useState(false);

  // Look if there are new rules since the last visit. This is free.
  useEffect(() => {
    refresh();
  }, [refresh]);

  function ask(text) {
    navigate("/wissen", { state: { question: text, send: true, owner: user.id } });
  }

  return (
    <main className="knowledge">
      <div className={question ? "knowledge-search" : "knowledge-search alone"}>
        <h1>{t("Was möchten Sie wissen?", "What would you like to know?")}</h1>
        <SearchForm onAsk={ask} onType={setTyped} />
        <p className="small mode">
          {t(
            "Die KI antwortet aus Dokumenten und Interviews. Eine neue Frage kostet 1 bis 2 Cent.",
            "The AI answers from documents and interviews. A new question costs 1 to 2 cents."
          )}
        </p>
      </div>

      {typed && <QuickResults typed={typed} />}
      {/* The key gives every new question a fresh card */}
      {question && (
        <Answer
          key={key}
          question={question}
          document={state.document}
          sendId={state.send ? key : ""}
          onEverywhere={ask}
        />
      )}
      {!question && !typed && showAll && <Topics />}
      {!question && !typed && rules.length > 0 && (
        <button className="link-button all-rules" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? t("Themen ausblenden", "Hide the topics") : t("Nach Themen stöbern", "Browse by topic")}
        </button>
      )}
      {!question && rules.length === 0 && (
        <p className="lead all-rules">
          {t("Hier ist noch kein Wissen.", "There is no knowledge here yet.")}{" "}
          <Link to="/dokumente" className="link">
            {t("Erstes Dokument hochladen", "Upload the first document")}
          </Link>
        </p>
      )}
    </main>
  );
}
