// The answer of the real AI to one question, with its sources and how the rules changed over time.
import { useEffect, useRef, useState } from "react";
import { askQuestion, findSavedAnswer, isRunning } from "./api.js";
import { formatDay, formatMonth, formatPeriod, today } from "./dates.js";
import { useLanguage } from "./language.jsx";
import { getRule } from "./search.js";
import Sources from "./Sources.jsx";
import TimeBar from "./TimeBar.jsx";

const WARNINGS = {
  contradiction: {
    de: "Zwei Regeln widersprechen sich, bitte einen Experten fragen:",
    en: "Two rules contradict each other, please ask an expert:",
  },
  no_source: {
    de: "Zu dieser Antwort gibt es keine Quelle. Verlassen Sie sich nicht darauf.",
    en: "This answer has no source. Do not rely on it.",
  },
  unchecked: {
    de: "Das steht nur in einem Originaltext, den niemand geprüft hat. Es kann veraltet sein.",
    en: "This comes from an original text that nobody has checked. It may be outdated.",
  },
  new_numbers: {
    de: "Diese Zahl steht so nicht in den Quellen, bitte prüfen:",
    en: "This number is not in the sources, please check:",
  },
};

// One rule that changed. With exact dates we show the time bar, otherwise a simple list.
function Change({ versions }) {
  const { language, t } = useLanguage();
  const [day, setDay] = useState(today);
  const exact = versions.every((rule) => rule.from && !rule.confirmed && !rule.corrected && !rule.pauses.length);

  if (!exact) {
    return (
      <div>
        <h2>{t("Das hat sich geändert", "This has changed")}</h2>
        <ul className="versions">
          {versions.toReversed().map((rule) => (
            <li key={rule.id}>
              <strong>{rule.text}</strong>
              <span>{formatPeriod(rule, language)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const rules = versions.map((rule) => ({ ...rule, label: rule.text }));
  const active = getRule({ rules }, day);
  const title =
    day === today
      ? `${t("Gilt heute", "Valid today")}, ${formatDay(today, language)}`
      : `${t("Stand", "In")} ${formatMonth(day, language)}`;

  return (
    <div>
      <div className="time-head">
        <h2>{title}</h2>
        {day !== today && (
          <button className="button button-light" onClick={() => setDay(today)}>
            {t("Zurück zu heute", "Back to today")}
          </button>
        )}
      </div>
      <p className="answer-text" aria-live="polite">
        {active
          ? active.text
          : t("Für diesen Zeitpunkt ist keine Regel bekannt.", "No rule is known for this time.")}
      </p>
      <TimeBar rules={rules} activeRule={active} day={day} onChange={setDay} label={title} />
    </div>
  );
}

function Result({ result }) {
  const { t } = useLanguage();

  return (
    <>
      <div className="answer-top">
        <div className="answer-main">
          {!result.found && <p className="value">{t("Noch nicht bekannt", "Not known yet")}</p>}
          <p className={result.found ? "answer-live" : "answer-text"}>{result.answer}</p>
          {result.warnings.map(([code, detail]) => (
            <p key={code + detail} className="warning">
              {t(WARNINGS[code])} {detail}
            </p>
          ))}
          {result.missing && (
            <p className="lead">
              {t("Ohne Ihren Namen für das nächste Interview gemerkt:", "Saved for the next interview, without your name:")}{" "}
              {result.missing}
            </p>
          )}
        </div>
        {(result.rules.length > 0 || result.sources.length > 0) && (
          <Sources rules={result.rules} others={result.sources} />
        )}
      </div>
      {result.changes.length === 1 && <Change versions={result.changes[0]} />}
      {result.changes.length > 1 && (
        <details className="changes">
          <summary className="link">
            {t(`${result.changes.length} Regeln haben sich geändert`, `${result.changes.length} rules have changed`)}
          </summary>
          {result.changes.map((versions) => (
            <Change key={versions[0].id} versions={versions} />
          ))}
        </details>
      )}
    </>
  );
}

const PROBLEMS = {
  ai_failed: {
    de: "Die KI antwortet gerade nicht. Der Grund steht im Terminal von api.py.",
    en: "The AI does not answer right now. The reason is in the terminal of api.py.",
  },
  not_ready: {
    de: "Die Regeln werden gerade geändert. Das Terminal von api.py sagt, was fehlt.",
    en: "The rules are being changed right now. The terminal of api.py says what is missing.",
  },
  document_gone: {
    de: "Dieses Dokument gibt es nicht mehr.",
    en: "This document does not exist any more.",
  },
  offline: {
    de: "Keine Verbindung zu Python. Läuft api.py noch?",
    en: "No connection to Python. Is api.py still running?",
  },
};

// Every press on "send" may ask the AI only once. After a reload we only look for the saved answer.
function takeSend(sendId) {
  const name = `sent-${sendId}`;
  const isNew = !sessionStorage.getItem(name);
  sessionStorage.setItem(name, "yes");
  return isNew;
}

// sendId: the number of this "send". It is empty if the person only opened an old question.
// document: the person searched only in this document. onEverywhere: search in all documents instead.
export default function LiveAnswer({ question, document = "", sendId, onEverywhere }) {
  const { t } = useLanguage();
  const [text] = useState(() => t(question)); // stays the same when the language changes
  const [result, setResult] = useState(null);
  const [step, setStep] = useState("looking"); // "looking", then maybe "asking", then "done"
  const [problem, setProblem] = useState("");
  const left = useRef(false); // the person may open another page before the answer arrives

  async function run(action) {
    try {
      const answer = await action();
      if (!left.current) setResult(answer);
    } catch (error) {
      if (!left.current) setProblem(error.message);
    }
    if (!left.current) setStep("done");
  }

  function askAi() {
    setProblem("");
    setStep("asking");
    run(() => askQuestion(text, document));
  }

  useEffect(() => {
    left.current = false;
    if ((sendId && takeSend(sendId)) || isRunning(text, document)) askAi();
    else run(() => findSavedAnswer(text, document));
    return () => {
      left.current = true;
    };
  }, []);

  return (
    <section className="card answer-card" aria-busy={step !== "done"}>
      <p className="lead">
        {text}
        {document && ` (${t("nur in", "only in")} ${document})`}
      </p>
      <div className="answer-live-area" aria-live="polite">
        {step === "asking" && (
          <p className="answer-live thinking">
            {t("Die KI liest die Regeln und Dokumente …", "The AI is reading the rules and documents …")}
          </p>
        )}
        {step === "done" && problem && <p className="answer-live">{t(PROBLEMS[problem] || PROBLEMS.offline)}</p>}
        {step === "done" && !problem && !result && (
          <p className="answer-live">
            {t(
              "Zu dieser Frage ist keine aktuelle Antwort gespeichert.",
              "There is no current answer saved for this question."
            )}
          </p>
        )}
        {step === "done" && result && <Result result={result} />}
      </div>
      {step === "done" && document && result && !result.found && (
        <button className="button" onClick={() => onEverywhere(text)}>
          {t("In allen Dokumenten suchen (1 bis 2 Cent)", "Search in all documents (1 to 2 cents)")}
        </button>
      )}
      {step === "done" && !result && problem !== "document_gone" && (
        <button className="button" onClick={askAi}>
          {t("KI fragen (1 bis 2 Cent)", "Ask the AI (1 to 2 cents)")}
        </button>
      )}
    </section>
  );
}
