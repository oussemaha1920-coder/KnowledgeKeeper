// Parts of the interview that the example and the real interview share.
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Lock } from "lucide-react";
import { useLanguage } from "./language.jsx";

export function Message({ from, children }) {
  return <div className={`message message-${from}`}>{children}</div>;
}

// example: a text for the button "Use an example answer". The real interview has none.
export function AnswerForm({ example, draft = "", onSend, onSkip, skipLabel }) {
  const { t } = useLanguage();
  const [text, setText] = useState(draft);
  const field = useRef(null);

  // The cursor is already in the field
  useEffect(() => {
    field.current.focus({ preventScroll: true });
  }, []);

  function send() {
    if (text.trim()) onSend(text.trim());
  }

  function handleKey(event) {
    // Enter sends the answer, Shift + Enter starts a new line
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  return (
    <form
      className="answer"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <div className="search">
        <textarea
          ref={field}
          rows="1"
          maxLength={4000}
          aria-label={t("Ihre Antwort", "Your answer")}
          placeholder={t("Antwort schreiben", "Write an answer")}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKey}
        />
        <button className="round-button" aria-label={t("Antwort senden", "Send answer")}>
          <ArrowUp size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="chips">
        {example && (
          <button type="button" className="chip" onClick={() => setText(example)}>
            {t("Beispielantwort einsetzen", "Use an example answer")}
          </button>
        )}
        <button type="button" className="chip" onClick={onSkip}>
          {skipLabel || t("Frage überspringen", "Skip this question")}
        </button>
      </div>
    </form>
  );
}

export function Privacy({ children }) {
  return (
    <section className="card privacy">
      <Lock size={24} aria-hidden="true" />
      <p>{children}</p>
    </section>
  );
}
