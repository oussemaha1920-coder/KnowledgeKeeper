// The list of old questions with a delete button.
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useLanguage } from "./language.jsx";

const LABELS = {
  answered: { de: "Beantwortet", en: "Answered" },
  unknown: { de: "Noch keine Antwort", en: "No answer yet" },
};

export default function HistoryList({ user, history, onRemove }) {
  const { t } = useLanguage();

  if (history.length === 0) return <p>{t("Noch keine Fragen.", "No questions yet.")}</p>;

  return (
    <ul className="history">
      {history.map(({ id, question, document, info, status }) => (
        <li key={id}>
          <Link to="/wissen" state={{ question, document, owner: user.id }} className="history-row">
            <strong>
              {question}
              {document && ` (${t("nur in", "only in")} ${document})`}
            </strong>
            <span>{info}</span>
            <span className={`status status-${status}`}>{t(LABELS[status])}</span>
          </Link>
          <button className="remove" aria-label={`${t("Löschen", "Delete")}: ${question}`} onClick={() => onRemove(id)}>
            <X size={20} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
