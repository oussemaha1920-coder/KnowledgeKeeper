// The page of one document: which rules came out of it, where they are used, and "delete".
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { areas } from "../data.js";
import { formatDay, formatPeriod } from "../dates.js";
import { PROBLEMS } from "../documentTexts.js";
import { useLanguage } from "../language.jsx";
import LiveRule from "../LiveRule.jsx";
import { STATUS } from "../rules.js";
import { modules } from "../training.js";
import { useDocuments } from "../useDocuments.js";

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

// Points that the document leaves open. They become questions in the next interview.
function OpenPoints({ questions }) {
  const { t } = useLanguage();

  return (
    <section className="card findings">
      <h2>{t("Unklare Punkte", "Unclear points")}</h2>
      {questions.length === 0 && (
        <div className="finding">
          <span>{t("Die KI hat nichts Unklares gefunden.", "The AI found nothing unclear.")}</span>
        </div>
      )}
      {questions.map((question) => (
        <div key={question} className="finding">
          <span>{question}</span>
        </div>
      ))}
      {questions.length > 0 && (
        <div className="finding">
          <small>{t("Das wird im nächsten Interview gefragt.", "The next interview asks about this.")}</small>
        </div>
      )}
    </section>
  );
}

// Only for the example data
function WhereUsed({ document }) {
  const { t } = useLanguage();

  return (
    <section className="card findings">
      <h2>{t("Wo es benutzt wird", "Where it is used")}</h2>
      <Link to="/wissen">
        <strong>{t("Wissen", "Knowledge")}</strong>
        <span>{t(`${document.rules.length} Regeln`, `${document.rules.length} rules`)}</span>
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
            "Das hat nicht geklappt. Der Grund steht im Terminal von api.py.",
            "This did not work. The reason is in the terminal of api.py."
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
  const { live, documents, changeArea, remove, readAgain } = useDocuments(user);
  const [problem, setProblem] = useState("");
  const [leaving, setLeaving] = useState(false);

  if (!documents || leaving) return <main className="documents" />;
  const document = documents.find((item) => item.id === id);
  if (!document) return <Navigate to="/dokumente" replace />;
  const { rules } = document;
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
      navigate("/dokumente", { state: { deleted: { id, name: document.name } } });
    });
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
            {document.type}, {formatDay(document.date, language)}
            {document.ownerName && `, ${t("hochgeladen von", "uploaded by")} ${document.ownerName}`}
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

      <div className="documents-body">
        <section className="card list-card documents-left">
          <h2>{t("Regeln aus diesem Dokument", "Rules from this document")}</h2>
          {live && document.state !== "ready" && <ReadBox state={document.state} onRead={() => run(() => readAgain(id))} />}
          {live && document.state === "ready" && rules.length === 0 && (
            <p className="empty">{t("Die KI hat keine Regeln gefunden.", "The AI found no rules.")}</p>
          )}
          {document.state === "draft" && (
            <p className="empty">
              {t(
                "Die KI hat diese Datei noch nicht gelesen. Danach stehen hier alle Regeln, mit Datum.",
                "The AI has not read this file yet. After that, you will see all its rules here, with their dates."
              )}
            </p>
          )}
          <ul className={live ? "rules live-rules" : "rules"}>
            {live && rules.map((rule) => <LiveRule key={rule.id} rule={rule} showStatus />)}
            {!live && rules.map((rule, index) => (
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
          {!live && <WhereUsed document={document} />}
          {live && document.state === "ready" && <OpenPoints questions={document.questions} />}

          {isBusy ? null : document.mine ? (
            <DeleteBox ruleCount={rules.length} onDelete={handleDelete} />
          ) : (
            <p className="small">
              {document.ownerName
                ? t(`Nur ${document.ownerName} kann dieses Dokument löschen.`, `Only ${document.ownerName} can delete this document.`)
                : t(
                    "Diese Datei liegt direkt im Ordner „documents“. Dort können Sie sie löschen.",
                    "This file was put directly into the folder “documents”. You can delete it there."
                  )}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
