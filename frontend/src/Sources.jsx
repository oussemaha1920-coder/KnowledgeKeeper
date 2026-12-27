// The sources of an answer: one line for each document. A click shows the quotes.
import { formatDay, formatPeriod } from "./dates.js";
import { useLanguage } from "./language.jsx";
import { STATUS } from "./rules.js";

// "oven_instruction.pdf, Page 1". For an interview we show the day, but not who said it.
export function getSourceName(rule, language) {
  if (rule.interview) {
    const day = formatDay(rule.interview, language);
    const expert = rule.expert || (language === "de" ? "einem Experten" : "an expert"); // a name only if they want it
    return language === "de" ? `Interview mit ${expert}, ${day}` : `Interview with ${expert}, ${day}`;
  }
  return rule.location ? `${rule.document}, ${rule.location}` : rule.document;
}

function Quote({ rule }) {
  const { language, t } = useLanguage();
  // In an interview nobody asks for the first day of a rule. "Start unknown" would only confuse.
  const period = rule.interview && (rule.confirmed || !rule.from) ? "" : formatPeriod(rule, language);

  return (
    <div className="quote">
      <p>{rule.quote ? t(`„${rule.quote}“`, `“${rule.quote}”`) : rule.text}</p>
      <p className="period">
        <span className={`status status-${rule.status}`}>{t(STATUS[rule.status])}</span> {period}
      </p>
    </div>
  );
}

export default function Sources({ rules, others }) {
  const { language, t } = useLanguage();

  const groups = new Map(); // source name -> its rules
  for (const rule of rules) {
    const name = getSourceName(rule, language);
    const group = groups.get(name) || [];
    // Two rules can come from the same sentence: show the sentence only once
    const same = group.findIndex((other) => rule.quote && other.quote && other.status === rule.status &&
      (other.quote.includes(rule.quote) || rule.quote.includes(other.quote)));
    if (same === -1) group.push(rule);
    else if (rule.quote.length > group[same].quote.length) group[same] = rule;
    groups.set(name, group);
  }

  return (
    <div className="sources">
      <h2>{t("Quellen", "Sources")}</h2>
      {[...groups].map(([name, group]) => (
        <details key={name} className="source">
          <summary>{name}</summary>
          {group.map((rule) => (
            <Quote key={rule.id} rule={rule} />
          ))}
        </details>
      ))}
      {others.map((name) => (
        <p key={name} className="source">
          {name}
        </p>
      ))}
    </div>
  );
}
