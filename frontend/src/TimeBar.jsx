// The time bar: which rule was valid when? The person moves the slider through the months.
import { useLanguage } from "./language.jsx";
import { toDate, toText, today } from "./dates.js";

const FIRST_YEAR = 2023;

// We count months from January 2023 (= 0). The bar ends half a year after today.
function toMonth(day) {
  const date = toDate(day);
  return (date.getFullYear() - FIRST_YEAR) * 12 + date.getMonth();
}

const TODAY_MONTH = toMonth(today);
const MONTHS = TODAY_MONTH + 7;
const START = new Date(FIRST_YEAR, 0, 1);
const END = new Date(FIRST_YEAR, MONTHS, 1);
const YEARS = Array.from({ length: Math.ceil(MONTHS / 12) }, (_, number) => FIRST_YEAR + number);

// Where is this day on the bar? 0 = left end, 100 = right end
function position(date) {
  return Math.min(100, Math.max(0, (100 * (date - START)) / (END - START)));
}

export default function TimeBar({ rules, activeRule, day, onChange, label }) {
  const { t } = useLanguage();

  function handleSlide(event) {
    const month = Number(event.target.value);
    // For the current month we take today, for all others the first day
    onChange(month === TODAY_MONTH ? today : toText(new Date(FIRST_YEAR, month, 1)));
  }

  return (
    <div className="time">
      <div className="time-bars" aria-hidden="true">
        {rules.map((rule) => {
          const left = position(toDate(rule.from));
          const right = rule.until ? position(toDate(rule.until)) : 100;
          return (
            <div
              key={rule.from}
              className={rule === activeRule ? "time-bar active" : "time-bar"}
              style={{ left: `${left}%`, width: `${right - left}%` }}
            >
              <span>{t(rule.value || rule.label)}</span>
            </div>
          );
        })}
      </div>
      <input
        type="range"
        min="0"
        max={MONTHS - 1}
        value={toMonth(day)}
        onChange={handleSlide}
        aria-label={t("Zeitpunkt wählen", "Choose a point in time")}
        aria-valuetext={label}
      />
      <div className="time-years" aria-hidden="true">
        {YEARS.map((year) => (
          <span key={year} style={{ left: `${position(new Date(year, 0, 1))}%` }}>
            {year}
          </span>
        ))}
      </div>
    </div>
  );
}
