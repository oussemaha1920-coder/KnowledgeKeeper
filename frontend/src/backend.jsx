// The connection to Python and the rules. Every page can ask with useBackend():
//   mode "loading"  we do not know yet if Python is running
//   mode "live"     everything is fine
//   mode "offline"  Python did not answer
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { loadRules } from "./api.js";

const BackendContext = createContext(null);

export function BackendProvider({ children }) {
  const [backend, setBackend] = useState({ mode: "loading", rules: [] });

  const refresh = useCallback(async () => {
    try {
      setBackend({ mode: "live", ...(await loadRules()) });
    } catch {
      // If somebody is in the middle of something, the page stays. Then the page itself shows the problem.
      setBackend((old) => (old.mode === "live" ? old : { mode: "offline", rules: [] }));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Python needs a few seconds to start: try again by itself
  const { mode } = backend;
  useEffect(() => {
    if (mode !== "offline") return;
    const timer = setInterval(refresh, 2000);
    return () => clearInterval(timer);
  }, [mode, refresh]);

  return <BackendContext.Provider value={{ ...backend, refresh }}>{children}</BackendContext.Provider>;
}

export function useBackend() {
  return useContext(BackendContext);
}
