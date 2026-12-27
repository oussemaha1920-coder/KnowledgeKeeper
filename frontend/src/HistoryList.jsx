// The list of old questions with a delete button. The start page and "Meine Übersicht" use it.
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useLanguage } from "./language.jsx";

const LABELS = {
  answered: { de: "Beantwortet", en: "Answered" },
  valid: { de: "Gilt heute", en: "Valid today" },
  changed: { de: "Hat sich geändert", en: "Has changed" },
  open: { de: "Nicht entschieden", en: "Not decided" },
  unknown: { de: "Noch keine Antwort", en: "No answer yet" },
};

export default function HistoryList({ user, history, onRemove }) {
  const { t } = useLanguage();

  if (history.length === 0) return <p>{t("Noch keine Fragen.", "No questions yet.")}</p>;

  return (
    <ul className="history">
      {history.map((entry) => (
        <li key={entry.id}>
          <Link to="/wissen" state={{ question: entry.question, document: entry.document, owner: user.id }} className="history-row">
            <strong>
              {t(entry.question)}
              {entry.document && ` (${t("nur in", "only in")} ${entry.document})`}
            </strong>
            <span>{t(entry.info)}</span>
            <span className={`status status-${entry.status}`}>{t(LABELS[entry.status])}</span>
          </Link>
          <button
            className="remove"
            aria-label={`${t("Löschen", "Delete")}: ${t(entry.question)}`}
            onClick={() => onRemove(entry.id)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
