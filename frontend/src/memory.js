// Remembers what each person did, until the browser tab is closed.
// In step 3 the database app.db does this job.

import { documents, users } from "./data.js";
import { PASS_SCORE } from "./training.js";

// If the shape of the data changes, we change this number and old data is ignored
const VERSION = "v2-";

function load(name, empty) {
  const text = sessionStorage.getItem(VERSION + name);
  return text ? JSON.parse(text) : empty;
}

function save(name, value) {
  sessionStorage.setItem(VERSION + name, JSON.stringify(value));
}

// ---------- Private: only for the person with this number ----------

export function loadInterview(userId) {
  return load(`interview-${userId}`, { number: 0, saved: [] });
}

export function saveInterview(userId, interview) {
  save(`interview-${userId}`, interview);
}

// "My overview": the questions of one person, the newest first
export function loadHistory(user) {
  return load(`history-${user.id}`, user.history);
}

export function addToHistory(user, entry) {
  // The same question can be a plain text or { de, en }: we compare it as text
  const key = (question) => JSON.stringify(question);
  const others = loadHistory(user).filter((old) => key(old.question) !== key(entry.question));
  save(`history-${user.id}`, [{ ...entry, id: crypto.randomUUID() }, ...others]);
}

export function findInHistory(user, question) {
  const text = JSON.stringify(question);
  return loadHistory(user).find((entry) => JSON.stringify(entry.question) === text);
}

export function removeFromHistory(user, id) {
  save(`history-${user.id}`, loadHistory(user).filter((entry) => entry.id !== id));
}

export function clearHistory(user) {
  save(`history-${user.id}`, []);
}

export function loadResults(user, level) {
  return load(`results-${user.id}-${level}`, user.learning.results[level] || []);
}

export function saveResult(user, level, number, score) {
  const results = [...loadResults(user, level)];
  results[number] = Math.max(score, results[number] || 0); // the best result counts
  save(`results-${user.id}-${level}`, results);
}

// How many modules are passed? The next one is open, the others stay locked.
export function countPassed(user, level) {
  const results = loadResults(user, level);
  const firstOpen = results.findIndex((score) => score < PASS_SCORE);
  return firstOpen === -1 ? results.length : firstOpen;
}

// ---------- Shared: everybody in the team sees this ----------

export function loadApprovedFacts() {
  return users.flatMap((user) => loadInterview(user.id).saved);
}

export function loadDocuments() {
  const deleted = load("deleted-documents", []);
  const changedAreas = load("document-areas", {});
  return [...load("new-documents", []), ...documents]
    .filter((document) => !deleted.includes(document.id))
    .map((document) => ({ ...document, area: changedAreas[document.id] || document.area }));
}

export function addDocuments(newDocuments) {
  save("new-documents", [...newDocuments, ...load("new-documents", [])]);
}

export function changeArea(id, area) {
  save("document-areas", { ...load("document-areas", {}), [id]: area });
}

// We only mark a document as deleted, so that "undo" can bring it back
export function deleteDocument(id) {
  save("deleted-documents", [...load("deleted-documents", []), id]);
}

export function restoreDocument(id) {
  save("deleted-documents", load("deleted-documents", []).filter((deleted) => deleted !== id));
}
