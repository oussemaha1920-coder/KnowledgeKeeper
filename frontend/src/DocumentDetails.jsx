// The page of one document: a search field that only searches in this document.
// Everything else (all rules, unclear points) stays closed until somebody wants to see it.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "./language.jsx";
import Answer from "./Answer.jsx";
import Rule from "./Rule.jsx";
import SearchForm from "./SearchForm.jsx";

export default function DocumentDetails({ user, document }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [asked, setAsked] = useState(null); // { text, id }: the last question on this page
  const { rules, questions } = document;

  return (
    <>
      {rules.length === 0 ? (
        <p className="lead">{t("Die KI hat hier keine Regeln gefunden.", "The AI found no rules here.")}</p>
      ) : (
        <div className="document-search">
          <h2>{t("Was möchten Sie aus diesem Dokument wissen?", "What do you want to know from this document?")}</h2>
          <SearchForm
            onAsk={(text) => setAsked({ text, id: crypto.randomUUID() })}
            placeholder={t("Zum Beispiel: Welche Termine stehen darin?", "For example: Which dates are in it?")}
          />
        </div>
      )}

      {asked && (
        <Answer
          key={asked.id}
          question={asked.text}
          document={document.name}
          sendId={asked.id}
          onEverywhere={(question) => navigate("/wissen", { state: { question, send: true, owner: user.id } })}
        />
      )}

      {rules.length > 0 && (
        <details className="card fold">
          <summary>{t("Was die KI darin gelesen hat", "What the AI read in it")}</summary>
          <ul className="rules live-rules">
            {rules.map((rule) => (
              <Rule key={rule.id} rule={rule} showStatus />
            ))}
          </ul>
        </details>
      )}
      {questions.length > 0 && (
        <details className="card fold">
          <summary>{t("Was darin unklar ist", "What is unclear in it")}</summary>
          <ul className="points">
            {questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
          <p className="small">{t("Das wird im nächsten Interview gefragt.", "The next interview asks about this.")}</p>
        </details>
      )}
    </>
  );
}
