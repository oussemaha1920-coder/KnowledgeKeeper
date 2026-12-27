// The interview. Python (talks.py) remembers where we are, this file only shows it:
//   start -> preparing -> answering <-> thinking -> checking -> next question ... -> finished
//   retry: the AI did not react to the last answer, for example without internet
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { deleteFact, doInterviewStep, loadInterview } from "../api.js";
import { useBackend } from "../backend.jsx";
import { formatDay } from "../dates.js";
import { AnswerForm, Message, Privacy } from "../InterviewParts.jsx";
import { useLanguage } from "../language.jsx";
import Offline from "../Offline.jsx";

const PROBLEMS = {
  ai_failed: {
    de: "Die KI antwortet gerade nicht. Der Grund steht im schwarzen Fenster.",
    en: "The AI does not answer right now. The reason is in the black window.",
  },
  offline: {
    de: "Die App läuft nicht. Starten Sie KnowledgeKeeper noch einmal. Ihre Antwort steht noch im Feld.",
    en: "The app is not running. Start KnowledgeKeeper again. Your answer is still in the field.",
  },
};

function StartCard({ gaps, isEmpty, role, onRole, onStart }) {
  const { t } = useLanguage();

  return (
    <form
      className="interview-start"
      onSubmit={(event) => {
        event.preventDefault();
        onStart(role.trim());
      }}
    >
      <p className="answer-live">
        {isEmpty
          ? t("Die KI fragt nach dem, was nur Sie wissen.", "The AI asks for the things that only you know.")
          : t(
              "Die KI hat die Dokumente gelesen. Jetzt fragt sie nach dem, was nur Sie wissen.",
              "The AI has read the documents. Now it asks for the things that only you know."
            )}
      </p>
      <p className="lead">
        {isEmpty
          ? t(
              "Es gibt noch kein Dokument. Mit Dokumenten werden die Fragen besser.",
              "There is no document yet. With documents, the questions get better."
            )
          : gaps === 0
          ? t("In den Dokumenten ist nichts mehr unklar.", "Nothing in the documents is unclear any more.")
          : gaps === 1
            ? t("1 Punkt in den Dokumenten ist unklar.", "1 point in the documents is unclear.")
            : t(`${gaps} Punkte in den Dokumenten sind unklar.`, `${gaps} points in the documents are unclear.`)}
      </p>
      <label>
        {t("Was machen Sie hier? Ein Satz reicht.", "What do you do here? One sentence is enough.")}
        <input
          value={role}
          maxLength={300}
          onChange={(event) => onRole(event.target.value)}
          placeholder={t("Zum Beispiel: Ich betreue unsere Kunden am Telefon", "For example: I look after our customers on the phone")}
        />
      </label>
      <button className="button">{t("Interview starten", "Start the interview")}</button>
      <p className="small">
        {t(
          "Sie können jederzeit aufhören und später weitermachen. Kosten: 3 bis 5 Cent für die Fragen, danach 1 bis 2 Cent pro Antwort.",
          "You can stop at any time and continue later. Cost: 3 to 5 cents for the questions, then 1 to 2 cents per answer."
        )}
      </p>
    </form>
  );
}

// What will be saved, before the expert says yes
function CheckCard({ facts, onSave, onCorrect, onReject }) {
  const { language, t } = useLanguage();
  const [showName, setShowName] = useState(false);

  return (
    <section className="card check">
      <h2>{t("Habe ich das richtig verstanden?", "Did I understand this correctly?")}</h2>
      <ul className="facts">
        {facts.map((fact) => (
          <li key={fact.key}>
            {fact.text}
            <small>
              {!fact.decided && <span>{t("Nur ein Vorschlag, noch keine Regel", "Only a suggestion, not a rule yet")}</span>}
              {fact.reason && (
                <span>
                  {t("Warum:", "Why:")} {fact.reason}
                </span>
              )}
              {fact.from && (
                <span>
                  {t("Ab", "From")} {formatDay(fact.from, language)}
                </span>
              )}
              {fact.until && (
                <span>
                  {t("Bis", "Until")} {formatDay(fact.until, language)}
                </span>
              )}
              {fact.replaces.map((old) => (
                <span key={old}>
                  {t("Ersetzt:", "Replaces:")} {old}
                </span>
              ))}
              {!fact.quoteFound && (
                <span className="unsure">
                  {t("Ich bin nicht sicher, ob Sie das so gesagt haben.", "I am not sure that you really said this.")}
                </span>
              )}
            </small>
          </li>
        ))}
      </ul>
      <label className="checkbox">
        <input type="checkbox" checked={showName} onChange={(event) => setShowName(event.target.checked)} />
        {t("Meinen Namen als Quelle zeigen", "Show my name as the source")}
      </label>
      <div className="button-row">
        <button className="button button-light" onClick={() => onSave(showName)}>
          {t("Ja, speichern", "Yes, save it")}
        </button>
        <button className="button button-dark" onClick={onCorrect}>
          {t("Korrigieren", "Correct it")}
        </button>
        <button className="button button-dark" onClick={onReject}>
          {t("Nicht speichern", "Do not save")}
        </button>
      </div>
    </section>
  );
}

// Experts also know things that the AI would never ask about
function OwnTopicCard({ onTell }) {
  const { t } = useLanguage();

  return (
    <section className="card own-topic">
      <h2>{t("Möchten Sie selbst etwas erzählen?", "Do you want to tell something yourself?")}</h2>
      <p>
        {t(
          "Zum Beispiel einen Trick, eine Warnung oder einen besonderen Kunden. Danach geht es hier weiter.",
          "For example a trick, a warning or a special customer. After that, you continue here."
        )}
      </p>
      <button className="button button-light" onClick={onTell}>
        {t("Eigenes Thema erzählen", "Tell my own topic")}
      </button>
    </section>
  );
}

const WHY = {
  contradiction: { de: "Das widerspricht sich:", en: "This is a contradiction:" },
  undecided: { de: "Das ist noch nicht entschieden:", en: "This is not decided yet:" },
  document: { de: "Das bleibt in einem Dokument offen:", en: "A document leaves this open:" },
  asked: { de: "Ein Kollege hat gefragt, und niemand wusste es:", en: "A colleague asked, and nobody knew it:" },
};

function WhyCard({ why }) {
  const { t } = useLanguage();

  return (
    <section className="card">
      <h2>{t("Warum diese Frage?", "Why this question?")}</h2>
      {why.length === 0 && (
        <p>
          {t(
            "Dazu steht in keinem Dokument etwas. Solches Wissen geht verloren, wenn niemand danach fragt.",
            "No document says anything about this. Such knowledge gets lost if nobody asks."
          )}
        </p>
      )}
      {why.map(({ kind, text }) => (
        <p key={text}>
          <strong>{t(WHY[kind])}</strong> {text}
        </p>
      ))}
    </section>
  );
}

function SavedCard({ saved, rules, onDelete, onConnect }) {
  const { t } = useLanguage();

  return (
    <section className="card">
      <h2>{t("Von Ihnen gespeichert", "Saved by you")}</h2>
      {rules && rules !== "failed" && (
        <p className="small" role="status">
          {t("Die neuen Regeln werden gerade verbunden …", "The new rules are being connected right now …")}
        </p>
      )}
      {rules === "failed" && (
        <>
          <p className="small">
            {t("Ihre Kollegen sehen die neuen Regeln noch nicht.", "Your colleagues cannot see the new rules yet.")}
          </p>
          <button className="button button-light" onClick={onConnect}>
            {t("Jetzt verbinden (1 Cent)", "Connect them now (1 cent)")}
          </button>
        </>
      )}
      <ul className="facts">
        {saved.toReversed().map((fact) => (
          <li key={fact.key} className="fact-row">
            <span>{fact.text}</span>
            <button
              className="remove"
              aria-label={`${t("Für alle löschen", "Delete for everybody")}: ${fact.text}`}
              title={t("Für alle löschen", "Delete for everybody")}
              onClick={() => onDelete(fact.key)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function InterviewPage() {
  const { t } = useLanguage();
  const { rules } = useBackend();
  const [interview, setInterview] = useState(null); // the last state from Python
  const [working, setWorking] = useState(""); // the step that runs right now, for example "answer"
  const [sent, setSent] = useState(""); // the answer that is on its way
  const [draft, setDraft] = useState(""); // an answer that did not arrive
  const [role, setRole] = useState("");
  const [correcting, setCorrecting] = useState(false);
  const [problem, setProblem] = useState("");
  const [failed, setFailed] = useState(false); // Python did not answer when the page opened

  const isBusy = useRef(false); // against a double click

  async function run(name, action, text = "") {
    if (isBusy.current) return;
    isBusy.current = true;
    setWorking(name);
    setSent(text);
    setProblem("");
    try {
      setInterview(await action());
      setDraft("");
      setCorrecting(false);
    } catch (error) {
      // "busy" and "wrong_step": another tab was faster. Then we only show the new state.
      if (!["busy", "wrong_step"].includes(error.message)) setProblem(error.message);
      if (error.message === "offline") setDraft(text);
      else await loadInterview().then(setInterview, () => {}); // for example: the phase is "retry" now
    }
    setWorking("");
    setSent("");
    isBusy.current = false;
  }

  const step = (name, details, text) => run(name, () => doInterviewStep(name, details), text);

  useEffect(() => {
    loadInterview().then(setInterview, () => setFailed(true));
  }, []);

  // Something still runs in Python, for example after a reload: look again every two seconds
  const isRunning = ["preparing", "thinking"].includes(interview?.phase);
  const isConnecting = interview?.rules && interview.rules !== "failed";
  useEffect(() => {
    if (working || (!isRunning && !isConnecting)) return;
    const timer = setInterval(() => loadInterview().then(setInterview, () => {}), 2000);
    return () => clearInterval(timer);
  }, [working, isRunning, isConnecting]);

  if (!interview) return <main className="interview">{failed && <Offline />}</main>;

  const { phase, question, own, facts, saved } = interview;
  const isWaiting = Boolean(working) || isRunning;
  const inQuestion = Boolean(question) && phase !== "preparing";
  const messages = [...interview.messages, ...(sent ? [{ from: "Expert", text: sent }] : [])];
  const canAnswer = !isWaiting && (phase === "answering" || (phase === "checking" && correcting));

  return (
    <main className="interview">
      <section className="card chat">
        <div className="chat-head">
          <h1>Interview</h1>
          {inQuestion && (
            <p>
              {own
                ? t("Ihr eigenes Thema", "Your own topic")
                : `${t("Frage", "Question")} ${interview.number} ${t("von", "of")} ${interview.total}`}
            </p>
          )}
        </div>

        {(phase === "preparing" || working === "start") && (
          <Message from="ai">
            <span className="thinking">
              {t("Die KI bereitet Ihre Fragen vor. Das dauert bis zu einer Minute …", "The AI is preparing your questions. This can take up to a minute …")}
            </span>
          </Message>
        )}

        {phase === "start" && !isWaiting && (
          <StartCard
            gaps={interview.gaps}
            isEmpty={rules.length === 0}
            role={role}
            onRole={setRole}
            onStart={(sentence) => step("start", { role: sentence })}
          />
        )}

        {inQuestion && (
          <div className="messages" aria-live="polite">
            {messages.map(({ from, text }, index) =>
              from === "Check" ? (
                <Message key={index} from="ai">
                  {t("Was stimmt noch nicht?", "What is not right yet?")}
                </Message>
              ) : (
                <Message key={index} from={from === "Expert" ? "me" : "ai"}>
                  {own && index === 0
                    ? t(
                        "Was sollten Ihre Kollegen wissen? Erzählen Sie es so, wie Sie es jemandem erklären, der neu ist.",
                        "What should your colleagues know? Tell it like you would explain it to somebody new."
                      )
                    : text}
                </Message>
              )
            )}
            {isWaiting && working !== "start" && (
              <Message from="ai">
                <span className="thinking">{t("Einen Moment …", "One moment …")}</span>
              </Message>
            )}
            {phase === "checking" && !isWaiting && (
              <Message from="ai">
                {correcting
                  ? t("Was stimmt noch nicht?", "What is not right yet?")
                  : t("Danke! Bitte prüfen Sie, was ich verstanden habe.", "Thank you! Please check what I understood.")}
              </Message>
            )}
          </div>
        )}

        {problem && !isWaiting && <p className="warning">{t(PROBLEMS[problem] || PROBLEMS.ai_failed)}</p>}

        {phase === "retry" && !isWaiting && (
          <div className="chips">
            <button className="button" onClick={() => step("retry")}>
              {t("Noch einmal versuchen", "Try again")}
            </button>
            <button className="button button-light" onClick={() => step("skip")}>
              {own ? t("Abbrechen", "Cancel") : t("Frage überspringen", "Skip this question")}
            </button>
          </div>
        )}

        {canAnswer && (
          <AnswerForm
            key={`${interview.number}-${own}-${messages.length}-${correcting}-${draft}`} // a new form for every answer
            draft={draft}
            onSend={(text) => step("answer", { text }, text)}
            onSkip={correcting ? () => setCorrecting(false) : () => step("skip")}
            skipLabel={
              correcting
                ? t("Doch nicht korrigieren", "Do not correct it")
                : own && t("Abbrechen", "Cancel")
            }
          />
        )}

        {phase === "finished" && !isWaiting && (
          <>
            <Message from="ai">
              {interview.total === 0
                ? t("Im Moment habe ich keine Fragen an Sie.", "I have no questions for you at the moment.")
                : t("Vielen Dank! Das waren alle Fragen.", "Thank you very much! Those were all the questions.")}
            </Message>
            {interview.skipped > 0 && (
              <button className="button" onClick={() => step("skipped")}>
                {interview.skipped === 1
                  ? t("Die übersprungene Frage ansehen", "Look at the skipped question")
                  : t(`${interview.skipped} übersprungene Fragen ansehen`, `Look at ${interview.skipped} skipped questions`)}
              </button>
            )}
            <div className="chips">
              <Link to="/wissen" className="button button-light">
                {t("Zum Wissen", "Go to Knowledge")}
              </Link>
              <button className="button button-light" onClick={() => step("start", { role: interview.role })}>
                {t("Neue Fragen suchen (3 bis 5 Cent)", "Look for new questions (3 to 5 cents)")}
              </button>
            </div>
          </>
        )}
      </section>

      <div className="interview-side">
        {phase === "checking" && !isWaiting && !correcting && (
          <CheckCard
            facts={facts}
            onSave={(showName) => step("confirm", { show_name: showName })}
            onCorrect={() => setCorrecting(true)}
            onReject={() => step("skip")}
          />
        )}
        {!isWaiting && interview.lastState === "unknown" && messages.length <= 1 && (
          <p className="small" role="status">
            {t(
              "Letzte Frage: nichts gespeichert. Die KI fragt später jemand anderen.",
              "Last question: nothing saved. The AI will ask somebody else later."
            )}
          </p>
        )}
        {!isWaiting && interview.lastState === "nothing" && messages.length <= 1 && (
          <p className="small" role="status">
            {t(
              "Nichts gespeichert: Darin war kein Wissen für die Arbeit.",
              "Nothing saved: there was no knowledge for the work in it."
            )}
          </p>
        )}
        {inQuestion && !own && <WhyCard why={question.why} />}
        {!isWaiting && !own && ["start", "answering", "finished"].includes(phase) && (
          <OwnTopicCard onTell={() => step("tell")} />
        )}
        {saved.length > 0 && (
          <SavedCard
            saved={saved}
            rules={interview.rules}
            onDelete={(key) => run("delete", () => deleteFact(key))}
            onConnect={() => step("connect")}
          />
        )}
        <Privacy>
          {t(
            "Dieses Gespräch sehen nur Sie. Nach jeder Frage wird es gelöscht. Ihre Kollegen sehen nur die Sätze, die Sie bestätigen, und Ihre Worte dazu.",
            "Only you can see this conversation. It is deleted after every question. Your colleagues only see the sentences that you confirm, and your words for them."
          )}
        </Privacy>
      </div>
    </main>
  );
}
