// Knows if Python is running. Every page can ask with useBackend():
//   mode "loading"  we do not know it yet
//   mode "live"     the rules come from the real database, the answers from the real AI
//   mode "example"  Python is not running or has no rules yet, so we show the example data
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { loadRules } from "./api.js";

const BackendContext = createContext(null);

export function BackendProvider({ children }) {
  const [backend, setBackend] = useState({ mode: "loading", rules: [], version: "", problem: "" });

  const refresh = useCallback(async () => {
    try {
      setBackend({ mode: "live", problem: "", ...(await loadRules()) });
    } catch (error) {
      setBackend({ mode: "example", rules: [], version: "", problem: error.message });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return <BackendContext.Provider value={{ ...backend, refresh }}>{children}</BackendContext.Provider>;
}

export function useBackend() {
  return useContext(BackendContext);
}
