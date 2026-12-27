// The connection to Python (api.py). Only this file talks to it.
// vite.config.js sends every address that starts with /api to Python.

import { addToHistory, findInHistory } from "./memory.js";

async function request(address, options) {
  let response;
  let data;
  try {
    response = await fetch(address, options);
    data = await response.json();
  } catch {
    throw new Error("offline"); // api.py is not running
  }
  if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "offline");
  return data;
}

// Free: only reads the database
export function loadRules() {
  return request("/api/rules");
}

const running = new Map(); // questions that wait for their answer right now

// Costs about 1 to 2 cents. The answer is saved in "Meine Übersicht",
// so opening the same question again is free.
export function askQuestion(user, question, text, version) {
  const key = `${user.id} ${text}`;
  if (!running.has(key)) {
    const answer = request("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: text }),
    })
      .then((result) => {
        addToHistory(user, {
          question,
          info: result.answer,
          status: result.found ? "answered" : "unknown",
          result,
          version,
        });
        return result;
      })
      .finally(() => running.delete(key));
    running.set(key, answer);
  }
  return running.get(key);
}

// An old answer only counts while the rules are still the same
export function getSavedAnswer(user, question, version) {
  const entry = findInHistory(user, question);
  return entry?.version === version ? entry.result : undefined;
}
