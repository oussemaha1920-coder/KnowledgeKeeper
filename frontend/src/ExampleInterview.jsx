// The interview with example data: the "AI" of this file is prepared, so it costs nothing.
// The real interview is in LiveInterview.jsx. Both use the same parts.
// One question goes through these phases:
//   answering -> thinking -> answering (follow-up) -> thinking -> checking -> next question
import { useState } from "react";
import { Link } from "react-router-dom";
import { today } from "./dates.js";
import { AnswerForm, Message, Privacy } from "./InterviewParts.jsx";
import { useLanguage } from "./language.jsx";
import { loadInterview, saveInterview } from "./memory.js";

const THINKING_TIME = 900; // milliseconds. The real AI needs a few seconds

function CheckCard({ facts, onSave, onCorrect }) {
  const { t } = useLanguage();
  const [showName, setShowName] = useState(false);

  return (
    <section className="card check">
      <h2>{t("Habe ich das richtig verstanden?", "Did I understand this correctly?")}</h2>
      <ul className="facts">
        {facts.map((fact) => (
          <li key={fact.de}>{t(fact)}</li>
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
      </div>
    </section>
  );
}

export default function ExampleInterview({ user }) {
  const { t } = useLanguage();
  const { questions } = user.interview;
  const [interview, setInterview] = useState(() => loadInterview(user.id));
  const [messages, setMessages] = useState([]); // the conversation about the current question
  const [phase, setPhase] = useState("answering");

  const current = questions[interview.number]; // undefined when all questions are finished
  const answers = messages.filter((message) => message.from === "me").length;

  // The "AI" of our example: it asks once more, then it shows what it understood.
  function send(text) {
    const newMessages = [...messages, { from: "me", text }];
    setMessages(newMessages);
    setPhase("thinking");
    setTimeout(() => {
      if (answers === 0 && current.followUp) {
        setMessages([...newMessages, { from: "ai", text: current.followUp }]);
        setPhase("answering");
      } else {
        setPhase("checking");
      }
    }, THINKING_TIME);
  }

  function correct() {
    setMessages([...messages, { from: "ai", text: { de: "Danke. Was stimmt noch nicht?", en: "Thank you. What is not right yet?" } }]);
    setPhase("answering");
  }

  function goToNextQuestion(newFacts) {
    const next = { number: interview.number + 1, saved: [...interview.saved, ...newFacts] };
    saveInterview(user.id, next);
    setInterview(next);
    setMessages([]);
    setPhase("answering");
  }

  function save(showName) {
    const source = showName
      ? { de: `Interview mit ${user.name}`, en: `Interview with ${user.name}` }
      : { de: "Interview, ohne Namen", en: "Interview, without a name" };
    goToNextQuestion(current.facts.map((text) => ({ text, source, date: today })));
  }

  return (
    <main className="interview">
      <section className="card chat">
        <div className="chat-head">
          <h1>Interview</h1>
          {current && (
            <p>
              {t("Frage", "Question")} {interview.number + 1} {t("von", "of")} {questions.length}
            </p>
          )}
        </div>

        {current ? (
          <>
            <div className="messages" aria-live="polite">
              <Message from="ai">{t(current.question)}</Message>
              {messages.map((message, index) => (
                <Message key={index} from={message.from}>
                  {t(message.text)}
                </Message>
              ))}
              {phase === "thinking" && <Message from="ai">{t("Einen Moment …", "One moment …")}</Message>}
              {phase === "checking" && (
                <Message from="ai">
                  {t("Danke! Bitte prüfen Sie, was ich verstanden habe.", "Thank you! Please check what I understood.")}
                </Message>
              )}
            </div>

            {phase === "answering" && (
              <AnswerForm
                key={`${interview.number}-${answers}`} // a new, empty form for every answer
                example={t(answers === 0 ? current.example : current.followUpExample || current.example)}
                onSend={send}
                onSkip={() => goToNextQuestion([])}
              />
            )}
          </>
        ) : (
          <>
            <Message from="ai">{t("Vielen Dank! Das waren alle Fragen.", "Thank you very much! Those were all the questions.")}</Message>
            <div className="chips">
              <Link to="/lernen" className="button">
                {t("Zum Training", "Go to the training")}
              </Link>
              <Link to="/" className="button button-light">
                {t("Zur Startseite", "Go to the start page")}
              </Link>
            </div>
          </>
        )}
      </section>

      <div className="interview-side">
        {phase === "checking" && <CheckCard facts={current.facts} onSave={save} onCorrect={correct} />}

        {current && (
          <section className="card">
            <h2>{t("Warum diese Frage?", "Why this question?")}</h2>
            <p>{t(current.why)}</p>
          </section>
        )}

        {interview.saved.length > 0 && (
          <section className="card">
            <h2>{t("Schon gespeichert", "Already saved")}</h2>
            <ul className="facts">
              {interview.saved.map((fact, index) => (
                <li key={index}>
                  {t(fact.text)}
                  <br />
                  <span className="small">{t(fact.source)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Privacy>
          {t(
            "Dieses Gespräch sehen nur Sie. Ihre Kollegen sehen nur, was Sie bestätigen.",
            "Only you can see this conversation. Your colleagues only see what you confirm."
          )}
        </Privacy>

        <p className="small">
          {t(
            "Beispiel: api.py läuft nicht. Die Fragen und Antworten der KI sind vorbereitet.",
            "Example: api.py is not running. The questions and answers of the AI are prepared."
          )}
        </p>
      </div>
    </main>
  );
}
