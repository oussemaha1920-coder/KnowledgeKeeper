// All documents of the company, for the start page, "Dokumente" and the page of one document.
import { useCallback, useEffect, useState } from "react";
import * as api from "./api.js";
import { useBackend } from "./backend.jsx";

export const TYPES = [".pdf", ".docx", ".pptx", ".eml", ".txt", ".md"]; // reader.py can read these
const BUSY = ["waiting", "reading", "comparing"];

export function useDocuments() {
  const { rules, refresh } = useBackend();
  const [answer, setAnswer] = useState(null); // the last answer of Python
  const [failed, setFailed] = useState(false);
  const busy = Boolean(answer?.documents.some((document) => BUSY.includes(document.state)));

  const reload = useCallback(async () => {
    try {
      setAnswer(await api.loadDocuments());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // While the AI reads, we ask every two seconds how far it is. At the end we fetch the new rules.
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(reload, 2000);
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
        await api.uploadDocument(file, area);
        await reload();
      } catch (error) {
        problems.push({ name: file.name, code: error.message });
      }
    }
    return problems;
  }

  async function changeArea(id, area) {
    await api.changeArea(id, area);
    await reload();
  }

  async function remove(id) {
    await api.deleteDocument(id);
    await refresh(); // its rules are gone too
  }

  async function readAgain(id) {
    await api.readDocument(id);
    await reload();
  }

  const documents = answer?.documents.map((document) => ({
    ...document,
    id: String(document.id), // the address of a page is always a text
    type: document.name.split(".").pop().toUpperCase(),
    rules: rules.filter((rule) => rule.document === document.name),
  }));
  return { documents, findings: answer?.findings || [], failed, upload, changeArea, remove, readAgain };
}
