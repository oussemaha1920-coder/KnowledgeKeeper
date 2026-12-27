// The page "Dokumente": upload files and find any document of the company again.
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FileText, Search, Upload } from "lucide-react";
import { areas, findings, users } from "../data.js";
import { formatDay, today } from "../dates.js";
import { useLanguage } from "../language.jsx";
import { addDocuments, loadDocuments, restoreDocument } from "../memory.js";
import { getAllRules } from "../rules.js";

const TYPES = [".pdf", ".docx", ".pptx", ".eml", ".txt", ".md"]; // reader.py can read these
const ALL = "all";
const PAGE_SIZE = 10; // a company has hundreds of documents, so we show them in portions

function UploadArea({ onFiles }) {
  const { t } = useLanguage();
  const [dragging, setDragging] = useState(false);

  return (
    <div
      className={dragging ? "upload dragging" : "upload"}
      onDragOver={(event) => {
        event.preventDefault(); // allows to drop a file here
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault(); // otherwise the browser would open the file
        setDragging(false);
        onFiles([...event.dataTransfer.files]);
      }}
    >
      <Upload size={40} strokeWidth={1.7} aria-hidden="true" />
      <h2>{t("Dateien hierher ziehen", "Drag files here")}</h2>
      <label className="button">
        {t("Dateien auswählen", "Choose files")}
        <input
          type="file"
          multiple
          accept={TYPES.join(",")}
          onChange={(event) => {
            onFiles([...event.target.files]);
            event.target.value = ""; // so the same file can be chosen again
          }}
        />
      </label>
      <p>{t("PDF, Word, PowerPoint, E-Mail oder Text", "PDF, Word, PowerPoint, email or text")}</p>
    </div>
  );
}

// Answers the question: "What do I get when I upload a file?"
function WhatHappens() {
  const { t } = useLanguage();

  return (
    <section className="card what-happens">
      <h2>{t("Was passiert mit einer Datei?", "What happens to a file?")}</h2>
      <ol>
        <li>
          <strong>{t("Die KI liest sie", "The AI reads it")}</strong>
          <span>{t("Sie sucht Regeln und ihr Datum.", "It looks for rules and their dates.")}</span>
        </li>
        <li>
          <Link to="/wissen">{t("Wissen", "Knowledge")}</Link>
          <span>{t("Neue Regeln, alte werden historisch.", "New rules, old ones become historical.")}</span>
        </li>
        <li>
          <Link to="/interview">{t("Interview", "Interview")}</Link>
          <span>{t("Unklares wird eine Frage an Experten.", "Unclear points become questions for experts.")}</span>
        </li>
        <li>
          <Link to="/lernen">{t("Lernen", "Learning")}</Link>
          <span>{t("Aus den Regeln entsteht das Training.", "The rules become the training.")}</span>
        </li>
      </ol>
    </section>
  );
}

function DocumentRow({ document, rules }) {
  const { language, t } = useLanguage();
  const area = areas.find((item) => item.id === document.area);
  const mine = rules.filter((rule) => rule.document?.id === document.id);
  const old = mine.filter((rule) => rule.status === "historical").length;

  return (
    <li>
      <Link to={`/dokumente/${document.id}`}>
        <FileText size={26} strokeWidth={1.7} aria-hidden="true" />
        <div>
          <strong>{t(document.name)}</strong>
          <span>
            {t(area.name)}, {document.type}, {formatDay(document.date, language)}
          </span>
        </div>
        {document.isNew ? (
          <span className="status status-changed">{t("Wartet", "Waiting")}</span>
        ) : (
          <span className="rule-count">
            {t(`${mine.length} ${mine.length === 1 ? "Regel" : "Regeln"}`, `${mine.length} ${mine.length === 1 ? "rule" : "rules"}`)}
            {old > 0 && t(`, ${old} historisch`, `, ${old} historical`)}
          </span>
        )}
      </Link>
    </li>
  );
}

export default function DocumentsPage({ user }) {
  const { t } = useLanguage();
  const { state } = useLocation(); // after deleting: { deleted: the document }
  const [documents, setDocuments] = useState(loadDocuments);
  const [deleted, setDeleted] = useState(state?.deleted);
  const [refused, setRefused] = useState([]); // names of files that the AI cannot read
  const [search, setSearch] = useState("");
  const [area, setArea] = useState(ALL);
  const [order, setOrder] = useState("newest");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const rules = getAllRules();
  const ids = documents.map((document) => document.id);
  const visibleFindings = findings.filter((finding) => finding.documentIds.every((id) => ids.includes(id)));

  // The words can be in the name or in the name of the person
  function matchesSearch(document) {
    const owner = users.find((person) => person.id === document.ownerId);
    return `${t(document.name)} ${document.type} ${owner.name}`.toLowerCase().includes(search.trim().toLowerCase());
  }

  const found = documents.filter(matchesSearch);
  const shown = found
    .filter((document) => area === ALL || document.area === area)
    .sort((a, b) => (order === "name" ? t(a.name).localeCompare(t(b.name)) : b.date.localeCompare(a.date)));

  // For now we only remember the names. In step 3 the files go to api.py and are really read.
  function handleFiles(files) {
    const canRead = (file) => TYPES.some((type) => file.name.toLowerCase().endsWith(type));
    addDocuments(
      files.filter(canRead).map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.name.split(".").pop().toUpperCase(),
        area: area === ALL ? "unsorted" : area, // the area that is open now
        date: today,
        ownerId: user.id,
        questions: 0,
        modules: [],
        isNew: true,
      }))
    );
    setDocuments(loadDocuments());
    setRefused(files.filter((file) => !canRead(file)).map((file) => file.name));
  }

  function undo() {
    restoreDocument(deleted.id);
    setDocuments(loadDocuments());
    setDeleted(null);
  }

  return (
    <main className="documents">
      <h1>{t("Dokumente", "Documents")}</h1>

      <div className="documents-top">
        <UploadArea onFiles={handleFiles} />
        <WhatHappens />
      </div>

      <div role="status">
        {deleted && (
          <div className="card notice">
            <p>
              {t("Gelöscht:", "Deleted:")} {t(deleted.name)}
            </p>
            <button className="button button-light" onClick={undo}>
              {t("Rückgängig machen", "Undo")}
            </button>
          </div>
        )}
        {refused.length > 0 && (
          <p className="problem">
            {t("Dieses Format kann die KI nicht lesen:", "The AI cannot read this format:")} {refused.join(", ")}
          </p>
        )}
        {documents.some((document) => document.isNew) && (
          <p className="small">
            {t(
              "Entwurf: Neue Dateien werden noch nicht gelesen und bleiben auf Ihrem Gerät.",
              "Draft: new files are not read yet and stay on your device."
            )}
          </p>
        )}
      </div>

      <div className="documents-body">
        <section className="card list-card documents-left">
          <div className="toolbar">
            <label className="filter">
              <Search size={20} aria-hidden="true" />
              <input
                aria-label={t("Dokument suchen", "Search documents")}
                placeholder={t("Dokument oder Person suchen", "Search a document or person")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <select aria-label={t("Sortieren", "Sort")} value={order} onChange={(event) => setOrder(event.target.value)}>
              <option value="newest">{t("Neueste zuerst", "Newest first")}</option>
              <option value="name">{t("Nach Name", "By name")}</option>
            </select>
          </div>
          <div className="chips" role="group" aria-label={t("Bereich", "Area")}>
            {[{ id: ALL, name: { de: "Alle", en: "All" } }, ...areas].map((item) => {
              const count = found.filter((document) => item.id === ALL || document.area === item.id).length;
              return (
                <button key={item.id} className="chip" aria-pressed={item.id === area} onClick={() => setArea(item.id)}>
                  {t(item.name)} <span>{count}</span>
                </button>
              );
            })}
          </div>

          {shown.length === 0 && <p className="empty">{t("Kein Dokument gefunden.", "No document found.")}</p>}
          <ul className="document-list">
            {shown.slice(0, limit).map((document) => (
              <DocumentRow key={document.id} document={document} rules={rules} />
            ))}
          </ul>
          {shown.length > limit && (
            <button className="button button-light" onClick={() => setLimit(limit + PAGE_SIZE)}>
              {t(`Mehr anzeigen (${shown.length - limit})`, `Show more (${shown.length - limit})`)}
            </button>
          )}
        </section>

        {visibleFindings.length > 0 && (
          <section className="card findings documents-right">
            <h2>{t("Das hat die KI gefunden", "What the AI found")}</h2>
            {visibleFindings.map(({ title, text, question }) => (
              <Link key={title.de} to={question ? "/wissen" : "/interview"} state={question && { question }}>
                <strong>{t(title)}</strong>
                <span>{t(text)}</span>
                <span className="link">{question ? t("Ansehen", "Have a look") : t("Zum Interview", "Go to the interview")}</span>
              </Link>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
