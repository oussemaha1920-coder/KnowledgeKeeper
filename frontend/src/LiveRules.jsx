// All rules of the real database: valid today, historical, later or not decided. This is free.
import { useState } from "react";
import { useBackend } from "./backend.jsx";
import { useLanguage } from "./language.jsx";
import LiveRule from "./LiveRule.jsx";
import { STATUS } from "./rules.js";

const ALL = "";

export default function LiveRules() {
  const { t } = useLanguage();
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
          <LiveRule key={rule.id} rule={rule} />
        ))}
      </ul>
    </section>
  );
}
