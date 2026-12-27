// The page "Wissen": a question, the answer with its source, and what was valid at other times.
// If Python runs, LiveAnswer and LiveRules show the real data. The parts in this file show the example data.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useBackend } from "../backend.jsx";
import { areas } from "../data.js";
import { formatDay, formatMonth, formatPeriod, today } from "../dates.js";
import { pick, useLanguage } from "../language.jsx";
import LiveAnswer from "../LiveAnswer.jsx";
import LiveRules from "../LiveRules.jsx";
import { addToHistory, loadDocuments } from "../memory.js";
import { getAllRules, getStatus, STATUS } from "../rules.js";
import LiveRule from "../LiveRule.jsx";
import { findAnswer, findRules, getRule } from "../search.js";
import SearchForm from "../SearchForm.jsx";
import TimeBar from "../TimeBar.jsx";

function Answer({ question, entry, startDay }) {
  const { language, t } = useLanguage();
  const [day, setDay] = useState(startDay || today);
  const rule = getRule(entry, day);
  const isToday = day === today;
  const title = isToday
    ? `${t("Gilt heute", "Valid today")}, ${formatDay(today, language)}`
    : `${t("Stand", "In")} ${formatMonth(day, language)}`;
  const exception = rule?.exception && day <= rule.exception.until ? t(rule.exception.text) : "";
  const document = rule && loadDocuments().find((item) => item.id === rule.documentId);
  const status = rule && getStatus(rule);
  const value = rule ? t(rule.value) : t("Keine Regel bekannt", "No rule known");

  return (
    <section className="card answer-card">
      <div className="answer-top">
        <div className="answer-main" aria-live="polite">
          <p className="lead">{t(question)}</p>
          {/* Short values like "225 °C" are shown bigger than words */}
          {value && <p className={value.length < 8 ? "value value-big" : "value"}>{value}</p>}
          <p className={value ? "answer-text" : "answer-text answer-only"}>
            {rule
              ? t(rule.text)
              : t("Für diesen Zeitpunkt steht nichts in den Dokumenten.", "The documents say nothing about this time.")}
          </p>
          {rule && (
            <p className="period">
              <span className={`status status-${status}`}>{t(STATUS[status])}</span> {formatPeriod(rule, language)}
            </p>
          )}
          {exception && <p className="lead">{exception}</p>}
          {entry.proposals?.map((proposal) => (
            <p key={proposal.documentId} className="lead">
              {t("Vorgeschlagen, aber nicht entschieden:", "Suggested, but not decided:")} {t(proposal.value)}
            </p>
          ))}
        </div>
        {rule && (
          <div className="source">
            <h2>{t(document ? document.name : rule.source)}</h2>
            <p>{rule.quote ? t(`„${rule.quote}“`, `“${rule.quote}”`) : t("Vom Experten geprüft und bestätigt.", "Checked and confirmed by the expert.")}</p>
            {document && (
              <Link to={`/dokumente/${document.id}`} className="link">
                {t("Dokument öffnen", "Open the document")}
              </Link>
            )}
          </div>
        )}
      </div>

      <div>
        <div className="time-head">
          <h2>{title}</h2>
          {!isToday && (
            <button className="button button-light" onClick={() => setDay(today)}>
              {t("Zurück zu heute", "Back to today")}
            </button>
          )}
        </div>
        <TimeBar rules={entry.rules} activeRule={rule} day={day} onChange={setDay} label={title} />
      </div>
    </section>
  );
}

function NoAnswer({ question }) {
  const { t } = useLanguage();

  return (
    <section className="card answer-card" aria-live="polite">
      <div>
        <p className="lead">{t(question)}</p>
        <p className="value">{t("Noch nicht bekannt", "Not known yet")}</p>
        <p className="answer-text">
          {t(
            "Dazu steht nichts in den Dokumenten. Die Frage kommt ohne Ihren Namen in das nächste Interview.",
            "The documents say nothing about this. The question goes into the next interview, without your name."
          )}
        </p>
      </div>
    </section>
  );
}

const ALL = "all";

// Only if somebody wants it: every rule, and if it is valid today, historical, later or not decided
function RuleList() {
  const { language, t } = useLanguage();
  const [status, setStatus] = useState("valid");
  const [area, setArea] = useState(ALL);

  const inArea = getAllRules().filter((rule) => area === ALL || rule.document?.area === area);
  const rules = inArea.filter((rule) => rule.status === status);

  return (
    <section className="card list-card">
      <div className="toolbar">
        <div className="chips" role="group" aria-label={t("Status", "Status")}>
          {Object.keys(STATUS).map((id) => (
            <button key={id} className="chip" aria-pressed={id === status} onClick={() => setStatus(id)}>
              {t(STATUS[id])} <span>{inArea.filter((rule) => rule.status === id).length}</span>
            </button>
          ))}
        </div>
        <select aria-label={t("Bereich", "Area")} value={area} onChange={(event) => setArea(event.target.value)}>
          <option value={ALL}>{t("Alle Bereiche", "All areas")}</option>
          {areas.map((item) => (
            <option key={item.id} value={item.id}>
              {t(item.name)}
            </option>
          ))}
        </select>
      </div>

      {rules.length === 0 && <p className="empty">{t("Hier gibt es keine Regeln.", "There are no rules here.")}</p>}
      <ul className="rules">
        {rules.map((rule, index) => (
          <li key={index}>
            {/* A historical rule opens at the time when it was valid */}
            <Link to="/wissen" state={{ question: rule.entry.question, day: getDayToShow(rule) }}>
              <span>{rule.document ? t(rule.entry.question) : t("Aus einem Interview", "From an interview")}</span>
              <strong>{t(rule.value)}</strong>
              <small>
                {rule.status === "open"
                  ? t("Nur ein Vorschlag", "Only a suggestion")
                  : formatPeriod(rule, language)}
                {", "}
                {t(rule.document ? rule.document.name : rule.source)}
              </small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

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
          <LiveRule key={rule.id} rule={rule} />
        ))}
      </ul>
      <p className="small">{t("Mit Enter antwortet die KI.", "Press Enter and the AI answers.")}</p>
    </section>
  );
}

function getDayToShow(rule) {
  if (rule.status === "historical") return rule.until;
  if (rule.status === "future") return rule.from;
  return today;
}

export default function KnowledgePage({ user }) {
  const { t } = useLanguage();
  const { state, key } = useLocation(); // the question travels with the page change
  const navigate = useNavigate();
  // After signing out, the "back" button must not show the question of somebody else
  const question = state?.owner && state.owner !== user.id ? undefined : state?.question;
  const { mode, problem, refresh } = useBackend();
  const [typed, setTyped] = useState("");
  const [showAll, setShowAll] = useState(false);
  const entry = question ? findAnswer(question) : null;

  // Look if there are new rules since the last visit. This is free.
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Every example question goes into "Meine Übersicht". Real questions are saved by Python.
  useEffect(() => {
    if (!question || mode !== "example") return;
    const answer = findAnswer(question);
    const rule = answer && getRule(answer, today);
    addToHistory(user, {
      question,
      info: {
        de: rule ? `Heute: ${pick(rule.value || rule.text, "de")}` : "Heute gefragt",
        en: rule ? `Today: ${pick(rule.value || rule.text, "en")}` : "Asked today",
      },
      status: rule ? "valid" : "unknown",
    });
  }, [question, user, mode]);

  function ask(text) {
    navigate("/wissen", { state: { question: text, send: true, owner: user.id } });
  }

  return (
    <main className="knowledge">
      <div className={question ? "knowledge-search" : "knowledge-search alone"}>
        <h1>{t("Was möchten Sie wissen?", "What would you like to know?")}</h1>
        <SearchForm onAsk={ask} onType={setTyped} />
        <p className="small mode">
          {mode === "live" &&
            t(
              "Die KI antwortet aus Dokumenten und Interviews. Eine neue Frage kostet 1 bis 2 Cent.",
              "The AI answers from documents and interviews. A new question costs 1 to 2 cents."
            )}
          {mode === "example" &&
            (problem === "not_ready"
              ? t(
                  "Beispieldaten: Die Datenbank ist noch nicht fertig. Das Terminal von api.py sagt, was fehlt.",
                  "Example data: the database is not ready yet. The terminal of api.py says what is missing."
                )
              : t("Beispieldaten: api.py läuft nicht, die KI ist aus.", "Example data: api.py is not running, the AI is off."))}
        </p>
      </div>

      {/* The key gives every new question a fresh card, so the slider starts at today */}
      {mode === "live" && typed && <QuickResults typed={typed} />}
      {mode === "live" && !question && !typed && showAll && <LiveRules />}
      {mode === "live" && question && (
        <LiveAnswer
          key={key}
          question={question}
          document={state.document}
          sendId={state.send ? key : ""}
          onEverywhere={ask}
        />
      )}
      {mode === "example" && !question && showAll && <RuleList />}
      {mode === "example" && entry && <Answer key={key} question={question} entry={entry} startDay={state.day} />}
      {mode === "example" && question && !entry && <NoAnswer question={question} />}
      {!question && !typed && mode !== "loading" && (
        <button className="link-button all-rules" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? t("Regeln ausblenden", "Hide the rules") : t("Alle Regeln ansehen", "See all rules")}
        </button>
      )}
    </main>
  );
}
