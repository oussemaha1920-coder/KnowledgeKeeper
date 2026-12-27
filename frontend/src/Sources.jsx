// The sources of an answer: one box for each document, with all its quotes.
import { formatDay, formatPeriod } from "./dates.js";
import { useLanguage } from "./language.jsx";
import { STATUS } from "./rules.js";

const FIRST_QUOTES = 2; // the others are behind "show more"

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
      {[...groups].map(([name, group]) => (
        <div key={name} className="source">
          <h2>{name}</h2>
          {group.slice(0, FIRST_QUOTES).map((rule) => (
            <Quote key={rule.id} rule={rule} />
          ))}
          {group.length > FIRST_QUOTES && (
            <details className="more">
              <summary className="link">
                {t(`${group.length - FIRST_QUOTES} weitere`, `${group.length - FIRST_QUOTES} more`)}
              </summary>
              {group.slice(FIRST_QUOTES).map((rule) => (
                <Quote key={rule.id} rule={rule} />
              ))}
            </details>
          )}
        </div>
      ))}
      {others.map((name) => (
        <div key={name} className="source">
          <h2>{name}</h2>
        </div>
      ))}
    </div>
  );
}
