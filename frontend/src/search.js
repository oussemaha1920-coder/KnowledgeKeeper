// Finds the answer to a question. This is only an example that looks for words.
// In step 3 api.py does this with ask.py and the real AI.

import { loadApprovedFacts } from "./memory.js";
import { getEntries } from "./rules.js";

// Words that say nothing about the subject
const SMALL_WORDS = new Set(
  ("wie was wer wann wo warum woran welche welcher ich man wir sie der die das den dem ein eine einen ist sind " +
    "wird muss soll kann und oder bei mit von für auf " +
    "how what who when where why which the and for are does did can must should you your our with this that " +
    "know has have there").split(" ")
);

export function getRule(entry, day) {
  // The rule that was valid on this day
  return entry.rules.find((rule) => rule.from <= day && (!rule.until || day <= rule.until));
}

// All languages of a text together, in small letters
function flatten(text) {
  return (typeof text === "string" ? text : `${text.de} ${text.en}`).toLowerCase();
}

export function findAnswer(question) {
  const text = flatten(question);
  const entry = getEntries().find((k) => k.words.some((word) => text.includes(word)));
  if (entry) return entry;

  // Look in the facts that experts approved in an interview.
  // At least half of the words of the question must be in the fact.
  const words = (text.match(/[a-zäöüß0-9]{3,}/g) || [])
    .filter((word) => !SMALL_WORDS.has(word))
    .map((word) => word.slice(0, 6));
  let best = null;
  let bestScore = 0;
  for (const fact of loadApprovedFacts()) {
    const score = words.filter((word) => flatten(fact.text).includes(word)).length;
    if (score > bestScore) [best, bestScore] = [fact, score];
  }
  if (!best || bestScore < words.length / 2) return null;

  const label = { de: "Aus dem Interview", en: "From the interview" };
  return { rules: [{ from: best.date, text: best.text, source: best.source, label }] };
}

// Finds rules of the real database while the person is typing. This runs in the browser and is free.
export function findRules(rules, typed, limit = 3) {
  const words = (typed.toLowerCase().match(/[a-zäöüß0-9]{2,}/g) || []).filter((word) => !SMALL_WORDS.has(word));
  if (words.length === 0) return [];

  // How many of the typed words start a word of the rule? "dou" finds "dough"
  function getScore(rule) {
    const text = ` ${rule.topic} ${rule.text}`.toLowerCase();
    return words.filter((word) => new RegExp(`[^a-zäöüß0-9]${word}`).test(text)).length;
  }

  return rules
    .filter((rule) => ["valid", "future"].includes(rule.status))
    .map((rule) => ({ rule, score: getScore(rule) }))
    .filter(({ score }) => score >= Math.ceil(words.length / 2))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ rule }) => rule);
}
