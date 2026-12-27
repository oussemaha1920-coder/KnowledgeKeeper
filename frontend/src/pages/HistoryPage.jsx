// The page "Meine Übersicht": all questions of this person. They can delete one or all of them.
import { useState } from "react";
import HistoryList from "../HistoryList.jsx";
import { useLanguage } from "../language.jsx";
import { clearHistory, loadHistory, removeFromHistory } from "../memory.js";

export default function HistoryPage({ user }) {
  const { t } = useLanguage();
  const [history, setHistory] = useState(() => loadHistory(user));
  const [asking, setAsking] = useState(false); // "Really delete everything?"

  function remove(id) {
    removeFromHistory(user, id);
    setHistory(loadHistory(user));
  }

  function removeAll() {
    clearHistory(user);
    setHistory([]);
    setAsking(false);
  }

  return (
    <main className="documents">
      <div className="page-head">
        <div>
          <h1>{t("Meine Übersicht", "My overview")}</h1>
          <p className="lead">
            {t("Ihre Fragen. Nur Sie können sie sehen und löschen.", "Your questions. Only you can see and delete them.")}
          </p>
        </div>
        {history.length > 0 && !asking && (
          <button className="button button-light" onClick={() => setAsking(true)}>
            {t("Alle löschen", "Delete all")}
          </button>
        )}
        {asking && (
          <div className="chips">
            <button className="button button-danger" onClick={removeAll}>
              {t(`${history.length} Fragen löschen`, `Delete ${history.length} questions`)}
            </button>
            <button className="button button-light" onClick={() => setAsking(false)}>
              {t("Abbrechen", "Cancel")}
            </button>
          </div>
        )}
      </div>
      <section className="card list-card">
        <HistoryList history={history} onRemove={remove} />
      </section>
    </main>
  );
}
