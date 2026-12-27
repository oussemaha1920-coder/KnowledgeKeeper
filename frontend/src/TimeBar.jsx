// The time bar: which rule was valid when? The person moves the slider through the months.
import { useLanguage } from "./language.jsx";
import { toDate, toText, today } from "./dates.js";

const THIS_YEAR = toDate(today).getFullYear();

export default function TimeBar({ rules, activeRule, day, onChange, label }) {
  const { t } = useLanguage();

  // The bar starts in the year of the oldest rule: at least 3 years ago, at most 8
  const oldest = Math.min(...rules.map((rule) => toDate(rule.from).getFullYear()));
  const firstYear = Math.max(THIS_YEAR - 8, Math.min(THIS_YEAR - 3, oldest));

  // We count months from January of the first year (= 0). The bar ends half a year after today.
  function toMonth(text) {
    const date = toDate(text);
    return (date.getFullYear() - firstYear) * 12 + date.getMonth();
  }

  const thisMonth = toMonth(today);
  const months = thisMonth + 7;
  const start = new Date(firstYear, 0, 1);
  const end = new Date(firstYear, months, 1);
  const years = Array.from({ length: Math.ceil(months / 12) }, (_, number) => firstYear + number);

  // Where is this day on the bar? 0 = left end, 100 = right end
  function position(date) {
    return Math.min(100, Math.max(0, (100 * (date - start)) / (end - start)));
  }

  function handleSlide(event) {
    const month = Number(event.target.value);
    // For the current month we take today, for all others the first day
    onChange(month === thisMonth ? today : toText(new Date(firstYear, month, 1)));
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
        max={months - 1}
        value={toMonth(day)}
        onChange={handleSlide}
        aria-label={t("Zeitpunkt wählen", "Choose a point in time")}
        aria-valuetext={label}
      />
      <div className="time-years" aria-hidden="true">
        {years.map((year) => (
          <span key={year} style={{ left: `${position(new Date(year, 0, 1))}%` }}>
            {year}
          </span>
        ))}
      </div>
    </div>
  );
}
