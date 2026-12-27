// All rules of the real database: valid today, historical, later or not decided. This is free.
import { useState } from "react";
import { useBackend } from "./backend.jsx";
import { formatPeriod } from "./dates.js";
import { useLanguage } from "./language.jsx";
import { STATUS } from "./rules.js";
import { getSourceName } from "./Sources.jsx";

const ALL = "";

export default function LiveRules() {
  const { language, t } = useLanguage();
  const { rules } = useBackend();
  const [status, setStatus] = useState("valid");
  const [topic, setTopic] = useState(ALL);

  const topics = [...new Set(rules.map((rule) => rule.topic))].sort((a, b) => a.localeCompare(b));
  const inTopic = rules.filter((rule) => topic === ALL || rule.topic === topic);
  const shown = inTopic
    .filter((rule) => rule.status === status)
    .sort((a, b) => a.topic.localeCompare(b.topic));

  return (
    <section className="card list-card">
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Status">
          {Object.keys(STATUS).map((id) => (
            <button key={id} className="chip" aria-pressed={id === status} onClick={() => setStatus(id)}>
              {t(STATUS[id])} <span>{inTopic.filter((rule) => rule.status === id).length}</span>
            </button>
          ))}
        </div>
        <select aria-label={t("Thema", "Topic")} value={topic} onChange={(event) => setTopic(event.target.value)}>
          <option value={ALL}>{t("Alle Themen", "All topics")}</option>
          {topics.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      {shown.length === 0 && <p className="empty">{t("Hier gibt es keine Regeln.", "There are no rules here.")}</p>}
      <ul className="rules live-rules">
        {shown.map((rule) => (
          <li key={rule.id}>
            <details>
              <summary>
                <span>{rule.topic}</span>
                <strong>{rule.text}</strong>
                <small>
                  {rule.status === "open" ? t("Nur ein Vorschlag", "Only a suggestion") : formatPeriod(rule, language)}
                  {rule.onlyFor.length > 0 && `, ${t("nur für", "only for")} ${rule.onlyFor.join(", ")}`}
                </small>
              </summary>
              <div className="rule-details">
                {rule.reason && (
                  <p>
                    {t("Warum:", "Why:")} {rule.reason}
                  </p>
                )}
                {rule.quote && <p>{t(`„${rule.quote}“`, `“${rule.quote}”`)}</p>}
                <p>
                  {t("Quelle:", "Source:")} {getSourceName(rule, language)}
                </p>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
