// The page of one document: which rules came out of it, where they are used, and "delete".
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { areas, users } from "../data.js";
import { formatDay, formatPeriod } from "../dates.js";
import { useLanguage } from "../language.jsx";
import { changeArea, deleteDocument, loadDocuments } from "../memory.js";
import { getAllRules, STATUS } from "../rules.js";
import { modules } from "../training.js";

function DeleteBox({ ruleCount, onDelete }) {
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
      {ruleCount > 0 && (
        <p>
          {t(
            `${ruleCount} ${ruleCount === 1 ? "Regel verschwindet" : "Regeln verschwinden"} aus Wissen. Ist das Dokument nur alt? Dann behalten Sie es: Alte Regeln werden von allein historisch.`,
            `${ruleCount} ${ruleCount === 1 ? "rule disappears" : "rules disappear"} from Knowledge. Is the document only old? Then keep it: old rules become historical by themselves.`
          )}
        </p>
      )}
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

export default function DocumentPage({ user }) {
  const { language, t } = useLanguage();
  const { id } = useParams(); // the last part of the address
  const navigate = useNavigate();
  const [document, setDocument] = useState(() => loadDocuments().find((item) => item.id === id));

  if (!document) return <Navigate to="/dokumente" replace />;

  const owner = users.find((person) => person.id === document.ownerId);
  const rules = getAllRules().filter((rule) => rule.document?.id === id);

  function handleArea(event) {
    changeArea(id, event.target.value);
    setDocument({ ...document, area: event.target.value });
  }

  function handleDelete() {
    deleteDocument(id);
    navigate("/dokumente", { state: { deleted: { id, name: document.name } } });
  }

  return (
    <main className="documents">
      <Link to="/dokumente" className="link">
        {t("Zurück zu allen Dokumenten", "Back to all documents")}
      </Link>
      <div className="page-head">
        <div>
          <h1>{t(document.name)}</h1>
          <p className="lead">
            {document.type}, {formatDay(document.date, language)}, {t("hochgeladen von", "uploaded by")} {owner.name}
          </p>
        </div>
        <label className="area-field">
          {t("Bereich", "Area")}
          <select value={document.area} onChange={handleArea}>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {t(area.name)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="documents-body">
        <section className="card list-card documents-left">
          <h2>{t("Regeln aus diesem Dokument", "Rules from this document")}</h2>
          {document.isNew && (
            <p className="empty">
              {t(
                "Die KI hat diese Datei noch nicht gelesen. Danach stehen hier alle Regeln, mit Datum.",
                "The AI has not read this file yet. After that, you will see all its rules here, with their dates."
              )}
            </p>
          )}
          <ul className="rules">
            {rules.map((rule, index) => (
              <li key={index}>
                <Link to="/wissen" state={{ question: rule.entry.question }}>
                  <span>{t(rule.entry.question)}</span>
                  <strong>{t(rule.value)}</strong>
                  <small>
                    <span className={`status status-${rule.status}`}>{t(STATUS[rule.status])}</span>{" "}
                    {rule.status !== "open" && formatPeriod(rule, language)}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="documents-right">
          <section className="card findings">
            <h2>{t("Wo es benutzt wird", "Where it is used")}</h2>
            <Link to="/wissen">
              <strong>{t("Wissen", "Knowledge")}</strong>
              <span>{t(`${rules.length} Regeln`, `${rules.length} rules`)}</span>
            </Link>
            <Link to="/interview">
              <strong>{t("Interview", "Interview")}</strong>
              <span>{t(`${document.questions} offene Fragen an Experten`, `${document.questions} open questions for experts`)}</span>
            </Link>
            <Link to="/lernen">
              <strong>{t("Lernen", "Learning")}</strong>
              <span>
                {document.modules.length > 0
                  ? document.modules.map((number) => t(modules[number].title)).join(", ")
                  : t("Noch kein Modul", "No module yet")}
              </span>
            </Link>
          </section>

          {document.ownerId === user.id ? (
            <DeleteBox ruleCount={rules.length} onDelete={handleDelete} />
          ) : (
            <p className="small">
              {t(`Nur ${owner.name} kann dieses Dokument löschen.`, `Only ${owner.name} can delete this document.`)}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
