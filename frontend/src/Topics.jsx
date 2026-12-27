// For people who do not know what to ask: first the topics, then only the rules of one topic. This is free.
// We never show all rules at once, because with many documents nobody could read them.
import { useState } from "react";
import { useBackend } from "./backend.jsx";
import { useLanguage } from "./language.jsx";
import Rule from "./Rule.jsx";

const FIRST_TOPICS = 12;

export default function Topics() {
  const { t } = useLanguage();
  const { rules } = useBackend();
  const [topic, setTopic] = useState("");
  const [showMore, setShowMore] = useState(false);

  const topics = [...new Set(rules.map((rule) => rule.topic))].sort((a, b) => a.localeCompare(b));
  const inTopic = rules.filter((rule) => rule.topic === topic);
  const current = inTopic.filter((rule) => rule.status !== "historical");
  const old = inTopic.filter((rule) => rule.status === "historical");

  return (
    <section className="card list-card topics">
      <div className="chips" role="group" aria-label={t("Themen", "Topics")}>
        {(showMore ? topics : topics.slice(0, FIRST_TOPICS)).map((name) => (
          <button
            key={name}
            className="chip"
            aria-pressed={name === topic}
            onClick={() => setTopic(name === topic ? "" : name)}
          >
            {name}
          </button>
        ))}
        {!showMore && topics.length > FIRST_TOPICS && (
          <button className="link-button" onClick={() => setShowMore(true)}>
            {t("Mehr Themen", "More topics")}
          </button>
        )}
      </div>

      {current.length > 0 && (
        <ul className="rules live-rules">
          {current.map((rule) => (
            <Rule key={rule.id} rule={rule} showStatus={rule.status !== "valid"} />
          ))}
        </ul>
      )}
      {/* The key closes the old rules again when somebody picks another topic */}
      {old.length > 0 && (
        <details key={topic}>
          <summary className="link">{t("Was früher galt", "What was valid before")}</summary>
          <ul className="rules live-rules">
            {old.map((rule) => (
              <Rule key={rule.id} rule={rule} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
