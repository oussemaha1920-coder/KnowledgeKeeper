// Small searches that run in the browser. They are fast and free. The AI is in ask.py.

// Words that say nothing about the subject
const SMALL_WORDS = new Set(
  ("wie was wer wann wo warum woran welche welcher ich man wir sie der die das den dem ein eine einen ist sind " +
    "wird muss soll kann und oder bei mit von für auf " +
    "how what who when where why which the and for are does did can must should you your our with this that " +
    "know has have there").split(" ")
);

// The rule that was valid on this day
export function getRule(rules, day) {
  return rules.find((rule) => rule.from <= day && (!rule.until || day <= rule.until));
}

// Finds rules while the person is typing. This runs in the browser and is free.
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
