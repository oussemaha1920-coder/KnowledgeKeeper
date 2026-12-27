// The page "Lernen": the learning path on the left, the slide with its script and the quiz on the right.
import { useState } from "react";
import { useLanguage } from "../language.jsx";
import { countPassed, loadResults, saveResult } from "../memory.js";
import { LEVELS, modules, PASS_SCORE } from "../training.js";

function percent(score) {
  return `${Math.round(score * 100)} %`;
}

function LearningPath({ passed, results, current, onOpen }) {
  const { t } = useLanguage();

  function describe(number) {
    if (number < passed) return `${t("Geschafft", "Passed")}, ${percent(results[number])}`;
    if (number === passed) return t("Jetzt dran", "Your next module");
    return t("Noch gesperrt", "Still locked");
  }

  return (
    <nav className="card path" aria-label={t("Lernpfad", "Learning path")}>
      {modules.map((module, number) => (
        <button
          key={module.title.de}
          disabled={number > passed}
          aria-current={number === current ? "step" : undefined}
          onClick={() => onOpen(number)}
        >
          <strong>{t(module.title)}</strong>
          <span>{describe(number)}</span>
        </button>
      ))}
    </nav>
  );
}

function Quiz({ questions, onFinish, onNext }) {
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
              {t("Nächstes Modul", "Next module")}
            </button>
          )}
          <button className={passed ? "button button-light" : "button"} onClick={repeat}>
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
      <h2>{t(question)}</h2>
      <div className="options">
        {options.map((option, index) => (
          <button key={index} className={getClass(index)} disabled={answered} onClick={() => choose(index)}>
            {t(option)}
          </button>
        ))}
      </div>
      <div className="feedback" aria-live="polite">
        {answered && (
          <>
            <p>
              <strong>{choice === solution ? t("Richtig.", "Correct.") : t("Leider falsch.", "Sorry, that is wrong.")}</strong> {t(why)}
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

export default function LearningPage({ user }) {
  const { t } = useLanguage();
  const [level, setLevel] = useState(user.learning.level);
  const [passed, setPassed] = useState(() => countPassed(user, level));
  const [current, setCurrent] = useState(Math.min(passed, modules.length - 1));
  const slide = modules[current].slides[level];

  function changeLevel(newLevel) {
    const newPassed = countPassed(user, newLevel);
    setLevel(newLevel);
    setPassed(newPassed);
    setCurrent(Math.min(newPassed, modules.length - 1));
  }

  function finishQuiz(score) {
    saveResult(user, level, current, score);
    setPassed(countPassed(user, level));
  }

  return (
    <main className="learning">
      <div className="learning-head">
        <h1>{t("Den Ofen verstehen", "Understanding the oven")}</h1>
        <div className="menu" role="group" aria-label={t("Niveau", "Level")}>
          {LEVELS.map(({ id, name }) => (
            <button key={id} aria-pressed={id === level} onClick={() => changeLevel(id)}>
              {t(name)}
            </button>
          ))}
        </div>
      </div>

      <div className="learning-body">
        <LearningPath passed={passed} results={loadResults(user, level)} current={current} onOpen={setCurrent} />
        <div className="module">
          <section className="slide">
            <h2>{t(slide.title)}</h2>
            <ul>
              {slide.points.map((point) => (
                <li key={point.de}>{t(point)}</li>
              ))}
            </ul>
          </section>
          <div className="module-bottom">
            <section className="card script">
              <h2>{t("Sprechtext", "Speaker script")}</h2>
              <p>{t(slide.script)}</p>
            </section>
            {/* The key gives every module and level a fresh quiz */}
            <Quiz
              key={`${level}-${current}`}
              questions={modules[current].quiz}
              onFinish={finishQuiz}
              onNext={current < modules.length - 1 ? () => setCurrent(current + 1) : null}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
