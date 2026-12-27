// All rules of the tool, and if they are valid today, historical, in the future or not decided.
// If a document is deleted, its rules disappear here, and so on all pages.

import { knowledge } from "./data.js";
import { today } from "./dates.js";
import { loadApprovedFacts, loadDocuments } from "./memory.js";

export const STATUS = {
  valid: { de: "Gilt heute", en: "Valid today" },
  historical: { de: "Historisch", en: "Historical" },
  future: { de: "Gilt später", en: "Valid later" },
  open: { de: "Nicht entschieden", en: "Not decided" },
};

export function getStatus(rule) {
  if (rule.until && rule.until < today) return "historical";
  if (rule.from > today) return "future";
  return "valid";
}

// The entries without the rules of deleted documents
export function getEntries() {
  const ids = new Set(loadDocuments().map((document) => document.id));
  const exists = (item) => ids.has(item.documentId);
  return knowledge
    .map((entry) => ({
      ...entry,
      rules: entry.rules.filter(exists),
      proposals: (entry.proposals || []).filter(exists),
    }))
    .filter((entry) => entry.rules.length > 0 || entry.proposals.length > 0);
}

// One long list with every single rule, also the facts from interviews
export function getAllRules() {
  const documents = loadDocuments();
  const getDocument = (id) => documents.find((document) => document.id === id);

  const fromDocuments = getEntries().flatMap((entry) => [
    ...entry.rules.map((rule) => ({ ...rule, status: getStatus(rule), entry, document: getDocument(rule.documentId) })),
    ...entry.proposals.map((rule) => ({ ...rule, status: "open", entry, document: getDocument(rule.documentId) })),
  ]);
  const fromInterviews = loadApprovedFacts().map((fact) => ({
    from: fact.date,
    value: fact.text,
    source: fact.source,
    status: "valid",
    entry: { question: fact.text },
  }));
  return [...fromInterviews, ...fromDocuments];
}
