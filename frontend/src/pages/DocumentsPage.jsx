// The page "Dokumente": upload files and find your own documents again.
// Their knowledge is for everybody (see "Wissen"), but nobody has to scroll through the files of the others.
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FileText, Search, Upload } from "lucide-react";
import { areas } from "../areas.js";
import { formatDay } from "../dates.js";
import { PROBLEMS, STATES } from "../documentTexts.js";
import { useLanguage } from "../language.jsx";
import Offline from "../Offline.jsx";
import { TYPES, useDocuments } from "../useDocuments.js";

const ALL = "all";
const PAGE_SIZE = 10;
const FEW = 6; // so many documents fit on the screen. Search and filters only appear if there are more
const FIRST_FINDINGS = 5;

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
      <p className="small">
        {t(
          "Die Liste sehen nur Sie. Das Wissen daraus finden alle, also bitte nichts Privates hochladen. Kosten: etwa 1 bis 3 Cent pro Datei.",
          "Only you see this list. Everybody can find the knowledge in it, so please upload nothing private. Cost: about 1 to 3 cents per file."
        )}
      </p>
    </div>
  );
}

// Answers the question: "What do I get when I upload a file?"
function WhatHappens() {
  const { t } = useLanguage();

  return (
    <details className="what-happens">
      <summary className="link">{t("Was passiert mit einer Datei?", "What happens to a file?")}</summary>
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
    </details>
  );
}

function DocumentRow({ document }) {
  const { language, t } = useLanguage();
  const area = areas.find((item) => item.id === document.area);

  return (
    <li>
      <Link to={`/dokumente/${document.id}`}>
        <FileText size={26} strokeWidth={1.7} aria-hidden="true" />
        <div>
          <strong>{document.name}</strong>
          <span>
            {t(area.name)}, {document.type}, {formatDay(document.date, language)}
          </span>
        </div>
        {document.state !== "ready" && (
          <span className={`status status-${document.state}`}>{t(STATES[document.state])}</span>
        )}
      </Link>
    </li>
  );
}

const FINDINGS = {
  contradiction: { de: "Zwei Regeln widersprechen sich", en: "Two rules contradict each other" },
  changed: { de: "Eine Regel hat sich geändert", en: "A rule has changed" },
  unclear: { de: "Etwas ist unklar", en: "Something is unclear" },
};

function Finding({ finding }) {
  const { t } = useLanguage();
  const { kind, text, other, source, other_source: otherSource } = finding;

  return (
    <div className="finding">
      <strong>{t(FINDINGS[kind])}</strong>
      <span>
        {kind === "changed" && t("Neu: ", "New: ")}
        {text}
      </span>
      {other && (
        <span>
          {kind === "changed" && t("Vorher: ", "Before: ")}
          {other}
        </span>
      )}
      <small>{[...new Set([source, otherSource])].filter(Boolean).join(", ")}</small>
    </div>
  );
}

function Findings({ findings }) {
  const { t } = useLanguage();
  const [all, setAll] = useState(false);

  return (
    <details className="card findings fold">
      <summary>{t("Das ist der KI aufgefallen", "What the AI noticed")}</summary>
      {(all ? findings : findings.slice(0, FIRST_FINDINGS)).map((finding, index) => (
        <Finding key={index} finding={finding} />
      ))}
      {!all && findings.length > FIRST_FINDINGS && (
        <button className="button button-light" onClick={() => setAll(true)}>
          {t("Mehr anzeigen", "Show more")}
        </button>
      )}
    </details>
  );
}

export default function DocumentsPage() {
  const { t } = useLanguage();
  const { state } = useLocation(); // after deleting: { deleted: the document }
  const { documents: loaded, findings, failed, upload } = useDocuments();
  const [deleted, setDeleted] = useState(state?.deleted);
  const [problems, setProblems] = useState([]); // files that did not work: { name, code }
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [area, setArea] = useState(ALL);
  const [order, setOrder] = useState("newest");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const documents = loaded || [];

  function matchesSearch(document) {
    return document.name.toLowerCase().includes(search.trim().toLowerCase());
  }

  const found = documents.filter(matchesSearch);
  const shown = found
    .filter((document) => area === ALL || document.area === area)
    .sort((a, b) => (order === "name" ? a.name.localeCompare(b.name) : b.date.localeCompare(a.date)));

  async function handleFiles(files) {
    setProblems([]);
    setDeleted(null);
    setSending(true);
    // The area that is open now. "unsorted" means: the AI chooses one.
    setProblems(await upload(files, area === ALL ? "unsorted" : area));
    setSending(false);
  }

  return (
    <main className="documents">
      <h1>{t("Ihre Dokumente", "Your documents")}</h1>

      <UploadArea onFiles={handleFiles} />
      <WhatHappens />

      {failed && <Offline />}
      <div role="status">
        {deleted && (
          <p className="card notice">
            {t("Gelöscht:", "Deleted:")} {deleted.name}
          </p>
        )}
        {sending && <p>{t("Wird hochgeladen …", "Uploading …")}</p>}
        {problems.map(({ name, code }) => (
          <p key={name} className="warning">
            <strong>{name}:</strong> {t(PROBLEMS[code] || PROBLEMS.offline)}
          </p>
        ))}
      </div>

      {documents.length > 0 && (
        <div className="documents">
          <section className="card list-card">
            {documents.length > FEW && (
              <>
                <div className="toolbar">
                  <label className="filter">
                    <Search size={20} aria-hidden="true" />
                    <input
                      aria-label={t("Dokument suchen", "Search documents")}
                      placeholder={t("Dokument suchen", "Search documents")}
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
                    if (count === 0 && item.id !== ALL && item.id !== area) return null; // hide empty areas
                    return (
                      <button key={item.id} className="chip" aria-pressed={item.id === area} onClick={() => setArea(item.id)}>
                        {t(item.name)} <span>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {loaded && shown.length === 0 && <p className="empty">{t("Kein Dokument gefunden.", "No document found.")}</p>}
            <ul className="document-list">
              {shown.slice(0, limit).map((document) => (
                <DocumentRow key={document.id} document={document} />
              ))}
            </ul>
            {shown.length > limit && (
              <button className="button button-light" onClick={() => setLimit(limit + PAGE_SIZE)}>
                {t("Mehr anzeigen", "Show more")}
              </button>
            )}
          </section>

          {findings.length > 0 && <Findings findings={findings} />}
        </div>
      )}
    </main>
  );
}
