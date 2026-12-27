// The start page: five closed tiles. Each one says in a short sentence what you can do there.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loadInterview, loadTraining } from "../api.js";
import { useBackend } from "../backend.jsx";
import { useLanguage } from "../language.jsx";
import { loadLevel } from "../level.js";
import { openWorld } from "../openWorld.js";
import {
  DocumentsPicture,
  InterviewPicture,
  KnowledgePicture,
  LearningPicture,
  OverviewPicture,
} from "../TilePictures.jsx";
import { useDocuments } from "../useDocuments.js";
import { useHistory } from "../useHistory.js";

let alreadySeen = false; // the tiles only fly in the first time, not after every click on "Start"

// world: the name of the colour in styles.css
function Tile({ to, world, title, text, info, children }) {
  const navigate = useNavigate();

  return (
    <Link to={to} className="tile" data-world={world} onClick={(event) => openWorld(event, () => navigate(to))}>
      <h2>{title}</h2>
      <p>{text}</p>
      <span className="tile-info">{info}</span>
      {children}
    </Link>
  );
}

// How far is this person? null = we do not know it (yet)
function useProgress(user) {
  const [questionsLeft, setQuestionsLeft] = useState(null);
  const [training, setTraining] = useState(null); // { passed, count }

  useEffect(() => {
    loadInterview().then(
      // Skipped questions are still open too
      (interview) => setQuestionsLeft(interview.total === 0 ? null : interview.left + interview.skipped),
      () => {}
    );
    loadTraining(loadLevel(user)).then(
      ({ modules }) =>
        setTraining({
          passed: modules.filter((module) => module.progress === "passed").length,
          count: modules.length,
        }),
      () => {}
    );
  }, [user]);

  return { questionsLeft, training };
}

export default function StartPage({ user }) {
  const { t } = useLanguage();
  const { rules } = useBackend();

  const { questionsLeft, training } = useProgress(user);
  const { documents } = useDocuments();
  const { history } = useHistory();

  useEffect(() => {
    alreadySeen = true;
  }, []);

  return (
    <main className="start">
      <h1>
        {t("Guten Tag", "Hello")}
        {user.guest === 0 && `, ${user.name.split(" ")[0]}`}
      </h1>
      <div className={alreadySeen ? "tiles" : "tiles tiles-enter"}>
        <Tile
          to="/interview"
          world="interview"
          title="Interview"
          text={t(
            "Die KI fragt, Sie erzählen. So bleibt Ihr Wissen in der Firma.",
            "The AI asks, you tell. That way your knowledge stays in the company."
          )}
          info={
            questionsLeft === null
              ? t("Interview starten", "Start the interview")
              : questionsLeft === 0
              ? t("Alles beantwortet", "Everything answered")
              : questionsLeft === 1
                ? t("Noch 1 Frage", "1 question left")
                : t(`Noch ${questionsLeft} Fragen`, `${questionsLeft} questions left`)
          }
        >
          <InterviewPicture />
        </Tile>

        <Tile
          to="/wissen"
          world="wissen"
          title={t("Wissen", "Knowledge")}
          text={t(
            "Stellen Sie eine Frage und sehen Sie, was heute gilt und was früher galt.",
            "Ask a question and see what is valid today and what was valid before."
          )}
          info={rules.length > 0 ? t("Frage stellen", "Ask a question") : t("Noch leer", "Still empty")}
        >
          <KnowledgePicture />
        </Tile>

        <Tile
          to="/lernen"
          world="lernen"
          title={t("Lernen", "Learning")}
          text={t(
            "Lernen Sie Schritt für Schritt, mit Folien und einem kurzen Quiz.",
            "Learn step by step, with slides and short quizzes."
          )}
          info={
            training &&
            (training.count === 0
              ? t("Training anlegen", "Create the training")
              : t(`${training.passed} von ${training.count} geschafft`, `${training.passed} of ${training.count} passed`))
          }
        >
          <LearningPicture passed={training?.passed || 0} count={Math.min(training?.count || 4, 7)} />
        </Tile>

        <Tile
          to="/dokumente"
          world="dokumente"
          title={t("Dokumente", "Documents")}
          text={t(
            "Laden Sie Dateien hoch. Die KI macht daraus Regeln, Fragen und Training.",
            "Upload files. The AI turns them into rules, questions and training."
          )}
          info={
            documents &&
            (documents.length === 1
              ? t("1 Dokument", "1 document")
              : t(`${documents.length} Dokumente`, `${documents.length} documents`))
          }
        >
          <DocumentsPicture />
        </Tile>

        <Tile
          to="/uebersicht"
          world="uebersicht"
          title={t("Meine Übersicht", "My overview")}
          text={t(
            "Finden Sie Ihre alten Fragen wieder. Nur Sie sehen sie.",
            "Find the questions you asked before. Only you can see them."
          )}
          info={
            history &&
            (history.length === 1
              ? t("1 Frage", "1 question")
              : t(`${history.length} Fragen`, `${history.length} questions`))
          }
        >
          <OverviewPicture />
        </Tile>
      </div>
    </main>
  );
}
