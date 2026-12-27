// All documents of the company, for the start page, "Dokumente" and the page of one document.
// If Python runs, they are real. Otherwise they are example data from the browser tab.
import { useCallback, useEffect, useState } from "react";
import * as api from "./api.js";
import { useBackend } from "./backend.jsx";
import { findings as exampleFindings, users } from "./data.js";
import { today } from "./dates.js";
import * as memory from "./memory.js";
import { getAllRules } from "./rules.js";

export const TYPES = [".pdf", ".docx", ".pptx", ".eml", ".txt", ".md"]; // reader.py can read these
const BUSY = ["waiting", "reading", "comparing"];

function getType(name) {
  return name.split(".").pop().toUpperCase();
}

function getOwnerName(id) {
  return users.find((user) => user.id === id)?.name || "";
}

// Both kinds of data get the same shape, so the pages do not have to know where they come from
function readExample(user) {
  const rules = getAllRules();
  const documents = memory.loadDocuments().map((document) => ({
    ...document,
    state: document.isNew ? "draft" : "ready",
    mine: document.ownerId === user.id,
    ownerName: getOwnerName(document.ownerId),
    rules: rules.filter((rule) => rule.document?.id === document.id),
    questionCount: document.questions,
  }));
  const ids = documents.map((document) => document.id);
  return { documents, findings: exampleFindings.filter((item) => item.documentIds.every((id) => ids.includes(id))) };
}

function readLive(answer, rules) {
  const documents = answer.documents.map((document) => ({
    ...document,
    id: String(document.id), // the address of a page is always a text
    type: getType(document.name),
    ownerName: getOwnerName(document.owner),
    rules: rules.filter((rule) => rule.document === document.name),
    questionCount: document.questions.length,
  }));
  return { documents, findings: answer.findings };
}

export function useDocuments(user) {
  const { mode, rules, refresh } = useBackend();
  const [answer, setAnswer] = useState(null); // the last answer of Python
  const [, setChanges] = useState(0); // example data: draw the page again after a change
  const live = mode === "live";
  const busy = live && answer?.documents.some((document) => BUSY.includes(document.state));

  const reload = useCallback(async () => {
    if (live) setAnswer(await api.loadDocuments());
    else setChanges((number) => number + 1);
  }, [live]);

  useEffect(() => {
    if (live) reload().catch(() => refresh());
  }, [live, reload, refresh]);

  // While the AI reads, we ask every two seconds how far it is. At the end we fetch the new rules.
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => reload().catch(() => refresh()), 2000);
    return () => {
      clearInterval(timer);
      refresh();
    };
  }, [busy, reload, refresh]);

  // Returns the files that did not work: [{ name, code }]
  async function upload(files, area) {
    const problems = [];
    for (const file of files) {
      try {
        if (!TYPES.some((type) => file.name.toLowerCase().endsWith(type))) throw new Error("wrong_type");
        if (live) await api.uploadDocument(file, area);
        else {
          memory.addDocuments([
            {
              id: crypto.randomUUID(),
              name: file.name,
              type: getType(file.name),
              area,
              date: today,
              ownerId: user.id,
              questions: 0,
              modules: [],
              isNew: true,
            },
          ]);
        }
        await reload();
      } catch (error) {
        problems.push({ name: file.name, code: error.message });
      }
    }
    return problems;
  }

  async function changeArea(id, area) {
    if (live) await api.changeArea(id, area);
    else memory.changeArea(id, area);
    await reload();
  }

  async function remove(id) {
    if (live) {
      await api.deleteDocument(id);
      await refresh(); // its rules are gone too
    } else memory.deleteDocument(id);
  }

  async function restore(id) {
    memory.restoreDocument(id); // only for the example data. A real document is really deleted.
    await reload();
  }

  async function readAgain(id) {
    await api.readDocument(id);
    await reload();
  }

  const loading = mode === "loading" || (live && !answer);
  const data = loading ? { documents: null, findings: [] } : live ? readLive(answer, rules) : readExample(user);
  return { live, ...data, upload, changeArea, remove, restore, readAgain };
}
