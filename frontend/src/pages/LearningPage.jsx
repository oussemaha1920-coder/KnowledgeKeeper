// The page "Lernen". It shows only one thing at a time:
//   the next module -> its slides, one after the other -> the quiz -> the next module
// The AI writes a module when the first person opens it. After that it is free for everybody.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { addRulesToTraining, loadModule, loadTraining, saveQuizResult, writeModule } from "../api.js";
import { useLanguage } from "../language.jsx";
import { LEVELS, loadLevel, saveLevel } from "../level.js";
import Offline from "../Offline.jsx";
import Quiz, { percent } from "../Quiz.jsx";

const PROBLEMS = {
  ai_failed: {
    de: "Die KI antwortet gerade nicht. Der Grund steht im schwarzen Fenster.",
    en: "The AI does not answer right now. The reason is in the black window.",
  },
  offline: {
    de: "Die App läuft nicht. Starten Sie KnowledgeKeeper noch einmal.",
    en: "The app is not running. Start KnowledgeKeeper again.",
  },
};

// The answers come in a new order every time, so nobody learns "the second one is right"
function shuffle(list) {
  return list
    .map((item) => ({ item, place: Math.random() }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
}

function prepareQuiz(quiz) {
  return shuffle(quiz).map(({ question, answers, correct, explanation }) => {
    const options = shuffle(answers);
    return { question, options, right: options.indexOf(correct), why: explanation };
  });
}

// What should this person do next? First what is open, then what changed after they passed it
function findNext(modules) {
  return modules.find((module) => module.progress === "open") || modules.find((module) => module.changed > 0);
}

function CreateCard({ newRules, isWorking, onCreate }) {
  const { t } = useLanguage();

  if (newRules === 0) {
    return (
      <section className="card next-module">
        <h2>{t("Es gibt noch nichts zu lernen", "There is nothing to learn yet")}</h2>
        <p className="lead">{t("Laden Sie zuerst ein Dokument hoch.", "Please upload a document first.")}</p>
        <Link to="/dokumente" className="button">
          {t("Zu den Dokumenten", "Go to the documents")}
        </Link>
      </section>
    );
  }
  return (
    <section className="card next-module">
      <h2>{t("Aus dem Wissen wird ein Training", "Turn the knowledge into a training")}</h2>
      <p className="lead">
        {t(
          "Die KI macht aus allen Dokumenten und Interviews wenige, kurze Module. Das gilt dann für alle.",
          "The AI turns all documents and interviews into a few short modules. Then everybody can use them."
        )}
      </p>
      {isWorking ? (
        <p className="thinking">{t("Die KI plant das Training …", "The AI is planning the training …")}</p>
      ) : (
        <button className="button" onClick={onCreate}>
          {t("Training anlegen (1 bis 2 Cent)", "Create the training (1 to 2 cents)")}
        </button>
      )}
    </section>
  );
}

function ModuleCard({ module, isWorking, onStart, onWrite }) {
  const { t } = useLanguage();
  const { state, progress, changed } = module;
  const isWriting = isWorking || state === "writing";

  return (
    <section className="card next-module" aria-busy={isWriting}>
      <p className="lead">
        {progress === "passed"
          ? `${t("Geschafft", "Passed")}, ${percent(module.score)}`
          : t("Ihr nächstes Modul", "Your next module")}
      </p>
      <h2>{module.title}</h2>

      {isWriting && (
        <p className="thinking" role="status">
          {t(
            "Die KI schreibt Folien und Quiz. Das dauert bis zu einer Minute …",
            "The AI is writing slides and a quiz. This can take up to a minute …"
          )}
        </p>
      )}

      {!isWriting && ["missing", "outdated"].includes(state) && (
        <>
          <p>
            {state === "missing"
              ? t(
                  "Dieses Modul hat auf Ihrem Niveau noch niemand geöffnet. Die KI schreibt es jetzt, danach ist es für alle kostenlos.",
                  "Nobody has opened this module at your level yet. The AI writes it now, after that it is free for everybody."
                )
              : t(
                  "Eine Regel hat sich geändert, der alte Text ist nicht mehr richtig. Die KI schreibt ihn neu.",
                  "A rule has changed, so the old text is not right any more. The AI writes it again."
                )}
          </p>
          <button className="button" onClick={onWrite}>
            {t("Modul schreiben lassen (2 bis 3 Cent)", "Let the AI write it (2 to 3 cents)")}
          </button>
        </>
      )}

      {!isWriting && ["ready", "incomplete"].includes(state) && (
        <>
          {changed > 0 && (
            <p>
              {changed === 1
                ? t("Seit Ihrem Quiz ist 1 Regel neu.", "1 rule is new since your quiz.")
                : t(`Seit Ihrem Quiz sind ${changed} Regeln neu.`, `${changed} rules are new since your quiz.`)}
            </p>
          )}
          <div className="chips">
            <button className="button" onClick={() => onStart("slides")}>
              {progress === "passed" ? t("Noch einmal ansehen", "Look at it again") : t("Anfangen", "Start")}
            </button>
            <button className="link-button" onClick={() => onStart("quiz")}>
              {t("Ich weiß das schon, direkt zum Quiz", "I know this already, go straight to the quiz")}
            </button>
          </div>
          {state === "incomplete" && (
            <button className="link-button" onClick={onWrite}>
              {t("Neue Regeln fehlen noch. Neu schreiben (2 bis 3 Cent)", "New rules are missing. Write it again (2 to 3 cents)")}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Slides({ content, onQuiz }) {
  const { t } = useLanguage();
  const [number, setNumber] = useState(0);
  const slide = content.slides[number];
  const isLast = number === content.slides.length - 1;

  return (
    <>
      <section className="slide" aria-live="polite">
        <p className="slide-number">
          {content.title}, {number + 1} {t("von", "of")} {content.slides.length}
        </p>
        <h2>{slide.title}</h2>
        <ul>
          {slide.bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      </section>
      {/* The key closes the explanation on every new slide */}
      <details key={number} className="slide-explain">
        <summary className="link">{t("Genauer erklären", "Explain it to me")}</summary>
        <p>{slide.notes}</p>
        <p className="small">
          {t("Quellen:", "Sources:")} {slide.sources.join("; ")}
        </p>
      </details>
      {content.check.length > 0 && (
        <p className="warning">
          {t(
            "Bitte prüfen, diese Zahlen stehen so nicht in den Regeln:",
            "Please check, these numbers are not in the rules:"
          )}{" "}
          {content.check.join(", ")}
        </p>
      )}
      <div className="slide-buttons">
        <button className="button button-light" disabled={number === 0} onClick={() => setNumber(number - 1)}>
          {t("Zurück", "Back")}
        </button>
        <button className="button" onClick={isLast ? onQuiz : () => setNumber(number + 1)}>
          {isLast ? t("Zum Quiz", "Go to the quiz") : t("Weiter", "Continue")}
        </button>
      </div>
    </>
  );
}

function ModuleList({ modules, onOpen }) {
  const { t } = useLanguage();

  function describe({ progress, score, changed }) {
    if (progress === "locked") return t("Noch gesperrt", "Still locked");
    if (progress === "open") return t("Jetzt dran", "Your next module");
    return `${t("Geschafft", "Passed")}, ${percent(score)}${changed > 0 ? `, ${t("neue Regeln", "new rules")}` : ""}`;
  }

  return (
    <details className="card fold">
      <summary>{t(`Alle Module (${modules.length})`, `All modules (${modules.length})`)}</summary>
      <div className="path">
        {modules.map((module) => (
          <button key={module.id} disabled={module.progress === "locked"} onClick={() => onOpen(module.id)}>
            <strong>{module.title}</strong>
            <span>{describe(module)}</span>
          </button>
        ))}
      </div>
    </details>
  );
}

export default function LearningPage({ user }) {
  const { t } = useLanguage();
  const [level, setLevel] = useState(() => loadLevel(user));
  const [training, setTraining] = useState(null); // the path of this person
  const [chosen, setChosen] = useState(""); // a module from the list. Empty = the next one
  const [content, setContent] = useState(null); // slides and quiz of the open module
  const [view, setView] = useState("card"); // "card", "slides" or "quiz"
  const [questions, setQuestions] = useState([]);
  const [working, setWorking] = useState(""); // "path" or "module", while the AI works for us
  const [problem, setProblem] = useState("");
  const [failed, setFailed] = useState(false); // Python did not answer when the page opened
  const current = useRef(""); // which level is on the screen when an answer arrives?

  useEffect(() => {
    current.current = level;
    setTraining(null);
    loadTraining(level).then(
      (answer) => current.current === level && setTraining(answer),
      () => setFailed(true)
    );
    return () => {
      current.current = "";
    };
  }, [level]);

  // Somebody else (or this person before a reload) lets the AI write: look again every two seconds
  const isWaiting = Boolean(training?.busy || training?.modules.some((module) => module.state === "writing"));
  useEffect(() => {
    if (working || !isWaiting) return;
    const timer = setInterval(
      () => loadTraining(level).then((answer) => current.current === level && setTraining(answer), () => {}),
      2000
    );
    return () => clearInterval(timer);
  }, [working, isWaiting, level]);

  async function run(name, action) {
    if (working) return;
    setWorking(name);
    setProblem("");
    try {
      const answer = await action();
      if (current.current === level && answer) setTraining(answer);
    } catch (error) {
      if (PROBLEMS[error.message]) setProblem(error.message);
      else await loadTraining(level).then(setTraining, () => {}); // somebody was faster: show the new state
    }
    setWorking("");
  }

  function changeLevel(newLevel) {
    saveLevel(user, newLevel);
    setLevel(newLevel);
    showCard("");
  }

  function showCard(id) {
    setChosen(id);
    setView("card");
    setContent(null);
    setProblem("");
  }

  function openView(newView, newContent = content) {
    if (newView === "quiz") setQuestions(prepareQuiz(newContent.quiz)); // a new order for every try
    setView(newView);
    window.scrollTo(0, 0);
  }

  if (!training) return <main className="learning">{failed && <Offline />}</main>;

  const { modules, newRules } = training;
  const next = findNext(modules);
  const module = modules.find((item) => item.id === chosen) || next;
  const passedCount = modules.filter((item) => item.progress === "passed").length;

  function start(newView) {
    run("open", async () => {
      const loaded = await loadModule(level, module.id);
      setChosen(module.id); // stay here, also when it is passed
      setContent(loaded);
      openView(newView, loaded);
    });
  }

  return (
    <main className="learning">
      <div className="learning-now">
        {view === "card" ? (
          <>
            <div className="learning-head">
              <h1>{t("Lernen", "Learning")}</h1>
              <div className="menu" role="group" aria-label={t("Niveau", "Level")}>
                {LEVELS.map(({ id, name }) => (
                  <button key={id} aria-pressed={id === level} disabled={Boolean(working)} onClick={() => changeLevel(id)}>
                    {t(name)}
                  </button>
                ))}
              </div>
            </div>

            {modules.length > 0 && (
              <>
                <p className="lead">
                  {t(`${passedCount} von ${modules.length} geschafft`, `${passedCount} of ${modules.length} passed`)}
                </p>
                <div className="steps" aria-hidden="true">
                  {modules.map((item) => (
                    <span
                      key={item.id}
                      className={item.progress === "passed" ? "passed" : item === module ? "now" : undefined}
                    />
                  ))}
                </div>
              </>
            )}

            {problem && <p className="warning">{t(PROBLEMS[problem])}</p>}

            {modules.length === 0 && (
              <CreateCard
                newRules={newRules}
                isWorking={working === "path" || training.busy}
                onCreate={() => run("path", () => addRulesToTraining(level))}
              />
            )}
            {module && (
              <ModuleCard
                module={module}
                isWorking={working === "module"}
                onStart={start}
                onWrite={() => run("module", () => writeModule(level, module.id))}
              />
            )}
            {modules.length > 0 && !module && (
              <section className="card next-module">
                <h2>{t("Alles geschafft!", "You passed everything!")}</h2>
                <p className="lead">
                  {t(
                    "Wenn sich eine Regel ändert, erscheint hier, was neu ist.",
                    "When a rule changes, you will see here what is new."
                  )}
                </p>
              </section>
            )}

            {modules.length > 0 && <ModuleList modules={modules} onOpen={showCard} />}

            {modules.length > 0 && newRules > 0 && (
              <p className="small">
                {newRules === 1
                  ? t("1 neue Regel ist noch in keinem Modul.", "1 new rule is not in a module yet.")
                  : t(`${newRules} neue Regeln sind noch in keinem Modul.`, `${newRules} new rules are not in a module yet.`)}{" "}
                {working === "path" || training.busy ? (
                  t("Die KI ordnet sie ein …", "The AI is sorting them …")
                ) : (
                  <button className="link-button" onClick={() => run("path", () => addRulesToTraining(level))}>
                    {t("Einordnen (1 Cent)", "Add them (1 cent)")}
                  </button>
                )}
              </p>
            )}
          </>
        ) : (
          <>
            <button className="link-button back" onClick={() => showCard(module.progress === "passed" ? "" : chosen)}>
              {t("Zurück zur Übersicht", "Back to the overview")}
            </button>
            {view === "slides" && <Slides content={content} onQuiz={() => openView("quiz")} />}
            {view === "quiz" && (
              <Quiz
                questions={questions}
                onFinish={(score) =>
                  saveQuizResult(level, module.id, score).then(setTraining, () => setProblem("offline"))
                }
                onNext={() => showCard("")}
                nextLabel={next ? t("Weiter zum nächsten Modul", "Go to the next module") : t("Zur Übersicht", "Go to the overview")}
                onSlides={() => openView("slides")}
              />
            )}
            {problem && <p className="warning">{t(PROBLEMS[problem])}</p>}
          </>
        )}
      </div>
    </main>
  );
}
