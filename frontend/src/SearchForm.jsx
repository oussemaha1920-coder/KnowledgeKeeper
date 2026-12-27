// The search field. With the example data it also shows short topics to try out.
import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { useLanguage } from "./language.jsx";
import { useBackend } from "./backend.jsx";
import { getEntries } from "./rules.js";

// onType: tells the page what is in the field. placeholder: another text for the empty field.
export default function SearchForm({ onAsk, onType, placeholder }) {
  const { t } = useLanguage();
  const { mode } = useBackend();
  const [text, setText] = useState("");

  function change(newText) {
    setText(newText);
    onType?.(newText);
  }

  function handleSubmit(event) {
    event.preventDefault(); // otherwise the browser would reload the page
    if (!text.trim()) return;
    onAsk(text.trim());
    change("");
  }

  return (
    <div className="search-form">
      <form className="search" onSubmit={handleSubmit}>
        <input
          id="question"
          aria-label={t("Ihre Frage", "Your question")}
          placeholder={placeholder || t("Frage stellen", "Ask a question")}
          autoComplete="off"
          minLength={3}
          maxLength={500}
          value={text}
          onChange={(event) => change(event.target.value)}
        />
        <button className="round-button" aria-label={t("Frage senden", "Send question")}>
          <ArrowUp size={22} aria-hidden="true" />
        </button>
      </form>
      {mode === "example" && (
        <div className="chips">
          {getEntries().slice(0, 4).map((entry) => (
            <button key={entry.label.de} className="chip" onClick={() => onAsk(entry.question)}>
              {t(entry.label)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
