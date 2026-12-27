// The answer of the real AI to one question, with its sources and how the rules changed over time.
import { useEffect, useState } from "react";
import { askQuestion, getSavedAnswer } from "./api.js";
import { useBackend } from "./backend.jsx";
import { formatDay, formatMonth, formatPeriod, today } from "./dates.js";
import { useLanguage } from "./language.jsx";
import { STATUS } from "./rules.js";
import { getRule } from "./search.js";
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

function Source({ rule }) {
  const { language, t } = useLanguage();

  return (
    <div className="source">
      <h2>{rule.document}</h2>
      <p>{rule.quote ? t(`„${rule.quote}“`, `“${rule.quote}”`) : rule.text}</p>
      <p className="period">
        <span className={`status status-${rule.status}`}>{t(STATUS[rule.status])}</span> {formatPeriod(rule, language)}
        {rule.location && `, ${rule.location}`}
      </p>
    </div>
  );
}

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
  // Texts that the AI used without a checked rule: we only know where they are
  const known = result.rules.map((rule) => `${rule.document}, ${rule.location}`);
  const otherSources = result.sources.filter((source) => !known.includes(source));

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
        {(result.rules.length > 0 || otherSources.length > 0) && (
          <div className="sources">
            {result.rules.map((rule) => (
              <Source key={rule.id} rule={rule} />
            ))}
            {otherSources.map((source) => (
              <div key={source} className="source">
                <h2>{source}</h2>
              </div>
            ))}
          </div>
        )}
      </div>
      {result.changes.map((versions) => (
        <Change key={versions[0].id} versions={versions} />
      ))}
    </>
  );
}

// send: true if the person just pressed "send". Only then we ask the AI, because that costs money.
export default function LiveAnswer({ user, question, send }) {
  const { t } = useLanguage();
  const { version } = useBackend();
  const [result, setResult] = useState(() => getSavedAnswer(user, question, version));
  const [asking, setAsking] = useState(send && !result);
  const [problem, setProblem] = useState("");
  const text = t(question);

  useEffect(() => {
    if (!asking) return;
    let left = false; // the person may open another page before the answer arrives
    askQuestion(user, question, text, version)
      .then((answer) => !left && setResult(answer))
      .catch((error) => !left && setProblem(error.message))
      .finally(() => !left && setAsking(false));
    return () => {
      left = true;
    };
  }, [asking]);

  function askAgain() {
    setProblem("");
    setAsking(true);
  }

  return (
    <section className="card answer-card" aria-busy={asking}>
      <p className="lead">{text}</p>
      <div className="answer-live-area" aria-live="polite">
        {asking && (
          <p className="answer-live thinking">
            {t("Die KI liest die Regeln und Dokumente …", "The AI is reading the rules and documents …")}
          </p>
        )}
        {!asking && problem && (
          <p className="answer-live">
            {problem === "ai_failed"
              ? t(
                  "Die KI antwortet gerade nicht. Der Grund steht im Terminal von api.py.",
                  "The AI does not answer right now. The reason is in the terminal of api.py."
                )
              : t(
                  "Keine Verbindung zu Python. Läuft api.py noch?",
                  "No connection to Python. Is api.py still running?"
                )}
          </p>
        )}
        {!asking && !problem && !result && (
          <p className="answer-live">
            {t(
              "Zu dieser Frage ist keine aktuelle Antwort gespeichert.",
              "There is no current answer saved for this question."
            )}
          </p>
        )}
        {!asking && result && <Result result={result} />}
      </div>
      {!asking && !result && (
        <button className="button" onClick={askAgain}>
          {t("KI fragen (1 bis 2 Cent)", "Ask the AI (1 to 2 cents)")}
        </button>
      )}
    </section>
  );
}
