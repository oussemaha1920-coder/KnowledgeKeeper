// The page of one document: which rules came out of it, where they are used, and "delete".
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { areas } from "../areas.js";
import { formatDay } from "../dates.js";
import { PROBLEMS } from "../documentTexts.js";
import { useLanguage } from "../language.jsx";
import DocumentDetails from "../DocumentDetails.jsx";
import Offline from "../Offline.jsx";
import { useDocuments } from "../useDocuments.js";

function DeleteBox({ onDelete }) {
  const { t } = useLanguage();
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button className="button button-light" onClick={() => setAsking(true)}>
        {t("Dokument löschen", "Delete document")}
      </button>
    );
  }
  return (
    <section className="card delete-box">
      <h2>{t("Wirklich für alle löschen?", "Really delete it for everybody?")}</h2>
      <p>
        {t(
          "Das Wissen daraus verschwindet auch. Ist das Dokument nur alt? Dann behalten Sie es: Alte Regeln werden von allein historisch.",
          "The knowledge in it disappears too. Is the document only old? Then keep it: old rules become historical by themselves."
        )}
      </p>
      <div className="chips">
        <button className="button button-danger" onClick={onDelete}>
          {t("Löschen", "Delete")}
        </button>
        <button className="button button-light" onClick={() => setAsking(false)}>
          {t("Behalten", "Keep it")}
        </button>
      </div>
    </section>
  );
}

// What is the AI doing with this document right now?
function ReadBox({ state, onRead }) {
  const { t } = useLanguage();

  return (
    <div className="read-box" role="status">
      <p>
        {state === "new" &&
          t("Die KI hat diese Datei noch nicht gelesen.", "The AI has not read this file yet.")}
        {state === "failed" &&
          t(
            "Das hat nicht geklappt. Der Grund steht im schwarzen Fenster.",
            "This did not work. The reason is in the black window."
          )}
        {["waiting", "reading"].includes(state) &&
          t("Die KI liest die Datei und sucht Regeln …", "The AI is reading the file and looking for rules …")}
        {state === "comparing" &&
          t("Die KI vergleicht die neuen Regeln mit den alten …", "The AI is comparing the new rules with the old ones …")}
      </p>
      {["new", "failed"].includes(state) && (
        <button className="button" onClick={onRead}>
          {t("KI lesen lassen (1 bis 3 Cent)", "Let the AI read it (1 to 3 cents)")}
        </button>
      )}
    </div>
  );
}

export default function DocumentPage({ user }) {
  const { language, t } = useLanguage();
  const { id } = useParams(); // the last part of the address
  const navigate = useNavigate();
  const { documents, failed, changeArea, remove, readAgain } = useDocuments();
  const [problem, setProblem] = useState("");
  const [leaving, setLeaving] = useState(false);

  if (!documents || leaving) return <main className="documents">{failed && <Offline />}</main>;
  const document = documents.find((item) => item.id === id);
  if (!document) return <Navigate to="/dokumente" replace />;
  const isBusy = ["waiting", "reading", "comparing"].includes(document.state);

  // Shows a problem instead of doing nothing
  async function run(action) {
    try {
      setProblem("");
      await action();
    } catch (error) {
      setProblem(error.message);
      setLeaving(false);
    }
  }

  function handleDelete() {
    run(async () => {
      setLeaving(true);
      await remove(id);
      navigate("/dokumente", { state: { deleted: { name: document.name } } });
    });
  }

  return (
    <main className="documents">
      <Link to="/dokumente" className="link">
        {t("Zurück zu allen Dokumenten", "Back to all documents")}
      </Link>
      <div className="page-head">
        <div>
          <h1>{document.name}</h1>
          <p className="lead">
            {document.type}, {formatDay(document.date, language)}
          </p>
        </div>
        <label className="area-field">
          {t("Bereich", "Area")}
          <select value={document.area} onChange={(event) => run(() => changeArea(id, event.target.value))}>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {t(area.name)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {problem && <p className="warning">{t(PROBLEMS[problem] || PROBLEMS.offline)}</p>}

      {document.state === "ready" ? (
        <DocumentDetails user={user} document={document} />
      ) : (
        <section className="card list-card">
          <ReadBox state={document.state} onRead={() => run(() => readAgain(id))} />
        </section>
      )}

      <div className="document-actions">
        {isBusy ? null : document.mine ? (
          <DeleteBox onDelete={handleDelete} />
        ) : (
          <p className="small">
            {t(
              "Diese Datei liegt direkt im Ordner „documents“. Dort können Sie sie löschen.",
              "This file was put directly into the folder “documents”. You can delete it there."
            )}
          </p>
        )}
      </div>
    </main>
  );
}
