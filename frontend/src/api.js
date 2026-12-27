// The connection to Python (api.py). Only this file talks to it.
// vite.config.js sends every address that starts with /api to Python.

let accountId = 0; // the number of the signed-in person

// body: an object, or a file
async function request(address, method = "GET", body) {
  let response;
  let data;
  try {
    response = await fetch(address, {
      method,
      // Python knows from the secret cookie who we are. X-User only checks that both sides agree.
      headers: {
        "Content-Type": body instanceof File ? "application/octet-stream" : "application/json",
        "X-User": accountId,
      },
      body: body instanceof File ? body : body && JSON.stringify(body),
    });
    data = await response.json();
  } catch {
    throw new Error("offline"); // api.py is not running
  }
  if (response.ok) return data;
  // Signed out, or signed in as somebody else in another tab: load the website again
  if (data.detail === "signed_out") window.location.reload();
  throw new Error(typeof data.detail === "string" ? data.detail : "offline");
}

// Free: only reads the database
export function loadRules() {
  return request("/api/rules");
}

// ---------- Who is signed in? ----------

// Returns { id, name, guest } or null. guest is 0 for a Google account.
export async function loadMe() {
  const me = await request("/api/me");
  accountId = me?.id || 0;
  return me;
}

// Returns { googleClientId, nonce } for the Google button
export function prepareLogin() {
  return request("/api/login");
}

// credential: the signed letter from Google. Python checks it in google_login.py.
export async function loginWithGoogle(credential) {
  const me = await request("/api/login/google", "POST", { credential });
  accountId = me.id;
  return me;
}

export async function loginAsGuest(guest) {
  const me = await request("/api/login/guest", "POST", { guest });
  accountId = me.id;
  return me;
}

export function logout() {
  accountId = 0;
  return request("/api/logout", "POST");
}

// ---------- The questions of this person ----------

export function loadQuestions() {
  return request("/api/questions");
}

export function deleteQuestion(id) {
  return request(`/api/questions/${id}`, "DELETE");
}

export function deleteAllQuestions() {
  return request("/api/questions", "DELETE");
}

// Free: returns the saved answer, or null
// document: search only in this document. "" = everywhere
export function findSavedAnswer(question, document) {
  return request("/api/ask", "POST", { question, document, only_saved: true });
}

const running = new Map(); // questions that wait for their answer right now

export function isRunning(question, document) {
  return running.has(`${accountId} ${document} ${question}`);
}

// Costs about 1 to 2 cents. Python saves the answer, so opening it again is free.
export function askQuestion(question, document) {
  const key = `${accountId} ${document} ${question}`;
  if (!running.has(key)) {
    running.set(
      key,
      request("/api/ask", "POST", { question, document }).finally(() => running.delete(key))
    );
  }
  return running.get(key);
}

// ---------- The documents of the company ----------

export function loadDocuments() {
  return request("/api/documents");
}

export function uploadDocument(file, area) {
  return request(`/api/documents?${new URLSearchParams({ name: file.name, area })}`, "POST", file);
}

export function readDocument(id) {
  return request(`/api/documents/${id}/read`, "POST");
}

export function changeArea(id, area) {
  return request(`/api/documents/${id}`, "PUT", { area });
}

export function deleteDocument(id) {
  return request(`/api/documents/${id}`, "DELETE");
}

// ---------- The interview. Every step returns the new state of the interview. ----------

export function loadInterview() {
  return request("/api/interview");
}

// step: "start", "tell", "answer", "retry", "confirm", "skip", "skipped" or "connect" (see api.py)
export function doInterviewStep(step, details = {}) {
  return request(`/api/interview/${step}`, "POST", details);
}

export function deleteFact(key) {
  return request(`/api/interview/facts/${key}`, "DELETE");
}

// ---------- Learning. level: "beginner", "advanced" or "expert" ----------

export function loadTraining(level) {
  return request(`/api/training/${level}`);
}

// Sorts new rules into modules: about 1 cent
export function addRulesToTraining(level) {
  return request(`/api/training/${level}/path`, "POST");
}

export function loadModule(level, id) {
  return request(`/api/training/${level}/${id}`);
}

// The AI writes the slides and the quiz: about 2 to 3 cents
export function writeModule(level, id) {
  return request(`/api/training/${level}/${id}/write`, "POST");
}

export function saveQuizResult(level, id, score) {
  return request(`/api/training/${level}/${id}/result`, "POST", { score });
}
