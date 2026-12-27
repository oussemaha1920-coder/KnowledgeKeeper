// The search field of the page "Wissen" and of every document.
import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { useLanguage } from "./language.jsx";

// onType: tells the page what is in the field. placeholder: another text for the empty field.
export default function SearchForm({ onAsk, onType, placeholder }) {
  const { t } = useLanguage();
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
  );
}
