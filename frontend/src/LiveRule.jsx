// One rule of the real database. A click shows why it exists and where it comes from.
import { formatPeriod } from "./dates.js";
import { useLanguage } from "./language.jsx";
import { STATUS } from "./rules.js";
import { getSourceName } from "./Sources.jsx";

export default function LiveRule({ rule, showStatus }) {
  const { language, t } = useLanguage();

  return (
    <li>
      <details>
        <summary>
          <span>{rule.topic}</span>
          <strong>{rule.text}</strong>
          <small>
            {showStatus && <span className={`status status-${rule.status}`}>{t(STATUS[rule.status])}</span>}{" "}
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
  );
}
