// The quiz at the end of a module. After every answer it says why.
// questions: [{ question, options, right: number of the right option, why }]
import { useState } from "react";
import { useLanguage } from "./language.jsx";

const PASS_SCORE = 0.75; // the same rule as in quiz.py: 3 of 4 answers must be right

export function percent(score) {
  return `${Math.round(score * 100)} %`;
}

// onSlides: a button that goes back to the slides, if the quiz was not passed
export default function Quiz({ questions, onFinish, onNext, nextLabel, onSlides }) {
  const { t } = useLanguage();
  const [number, setNumber] = useState(0); // which question
  const [choice, setChoice] = useState(null); // which answer, null = not answered yet
  const [right, setRight] = useState(0); // how many were right

  function choose(option) {
    setChoice(option);
    const newRight = right + (option === questions[number].right ? 1 : 0);
    setRight(newRight);
    if (number === questions.length - 1) onFinish(newRight / questions.length);
  }

  function goOn() {
    setNumber(number + 1);
    setChoice(null);
  }

  function repeat() {
    setNumber(0);
    setChoice(null);
    setRight(0);
  }

  if (number === questions.length) {
    const score = right / questions.length;
    const passed = score >= PASS_SCORE;
    return (
      <section className="card quiz" aria-live="polite">
        <h2>{passed ? t("Geschafft!", "Passed!") : t("Noch nicht geschafft", "Not passed yet")}</h2>
        <p className="value value-big">{percent(score)}</p>
        <p>
          {t(
            `${right} von ${questions.length} richtig. Sie brauchen ${percent(PASS_SCORE)}.`,
            `${right} of ${questions.length} correct. You need ${percent(PASS_SCORE)}.`
          )}
        </p>
        <div className="chips">
          {passed && onNext && (
            <button className="button" onClick={onNext}>
              {nextLabel || t("Nächstes Modul", "Next module")}
            </button>
          )}
          {!passed && onSlides && (
            <button className="button" onClick={onSlides}>
              {t("Folien noch einmal ansehen", "Look at the slides again")}
            </button>
          )}
          <button className={passed || onSlides ? "button button-light" : "button"} onClick={repeat}>
            {t("Quiz wiederholen", "Repeat the quiz")}
          </button>
        </div>
      </section>
    );
  }

  const { question, options, right: solution, why } = questions[number];
  const answered = choice !== null;

  function getClass(option) {
    if (!answered) return "";
    if (option === solution) return "right";
    return option === choice ? "wrong" : "";
  }

  return (
    <section className="card quiz">
      <p className="small">
        Quiz, {t("Frage", "question")} {number + 1} {t("von", "of")} {questions.length}
      </p>
      <h2>{question}</h2>
      <div className="options">
        {options.map((option, index) => (
          <button key={index} className={getClass(index)} disabled={answered} onClick={() => choose(index)}>
            {option}
          </button>
        ))}
      </div>
      <div className="feedback" aria-live="polite">
        {answered && (
          <>
            <p>
              <strong>{choice === solution ? t("Richtig.", "Correct.") : t("Leider falsch.", "Sorry, that is wrong.")}</strong> {why}
            </p>
            <button className="button" onClick={goOn}>
              {number === questions.length - 1 ? t("Ergebnis ansehen", "See the result") : t("Weiter", "Continue")}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
