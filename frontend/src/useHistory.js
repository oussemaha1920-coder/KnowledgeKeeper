// The old questions of one person, for the start page and "Meine Übersicht".
// If Python runs, they come from the private database. Otherwise from the browser tab (example data).
import { useEffect, useState } from "react";
import { deleteAllQuestions, deleteQuestion, loadQuestions } from "./api.js";
import { useBackend } from "./backend.jsx";
import { clearHistory, loadHistory, removeFromHistory } from "./memory.js";

export function useHistory(user) {
  const { mode } = useBackend();
  const [history, setHistory] = useState(null); // null = still loading
  const [failed, setFailed] = useState(false);
  const live = mode === "live";

  async function run(action) {
    try {
      setHistory(await action());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    if (mode !== "loading") run(() => (live ? loadQuestions() : loadHistory(user)));
  }, [mode, user]);

  function remove(id) {
    return run(async () => {
      if (live) await deleteQuestion(id);
      else removeFromHistory(user, id);
      return history.filter((entry) => entry.id !== id);
    });
  }

  function clear() {
    return run(async () => {
      if (live) await deleteAllQuestions();
      else clearHistory(user);
      return [];
    });
  }

  return { history, failed, remove, clear };
}
