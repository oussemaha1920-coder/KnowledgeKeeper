// The old questions of one person, for the start page and "Meine Übersicht".
import { useEffect, useState } from "react";
import { deleteAllQuestions, deleteQuestion, loadQuestions } from "./api.js";

export function useHistory() {
  const [history, setHistory] = useState(null); // null = still loading
  const [failed, setFailed] = useState(false);

  async function run(action) {
    try {
      setHistory(await action());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    run(loadQuestions);
  }, []);

  function remove(id) {
    return run(async () => {
      await deleteQuestion(id);
      return history.filter((entry) => entry.id !== id);
    });
  }

  function clear() {
    return run(async () => {
      await deleteAllQuestions();
      return [];
    });
  }

  return { history, failed, remove, clear };
}
