// Small helpers for dates. We write days as text like "2026-12-27":
// this way "earlier" is simply "smaller", e.g. "2024-03-01" < "2026-12-27".

const LOCALES = { de: "de-DE", en: "en-GB" };

export function toText(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function toDate(text) {
  const [year, month, day] = text.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const today = toText(new Date());

export function formatDay(text, language) {
  return toDate(text).toLocaleDateString(LOCALES[language], { day: "numeric", month: "long", year: "numeric" });
}

export function formatMonth(text, language) {
  return toDate(text).toLocaleDateString(LOCALES[language], { month: "long", year: "numeric" });
}

// "1 May 2023 to 29 February 2024", "since ..." or "from ..."
export function formatPeriod(rule, language) {
  const from = formatDay(rule.from, language);
  const german = language === "de";
  if (rule.until) return `${from} ${german ? "bis" : "to"} ${formatDay(rule.until, language)}`;
  if (rule.from > today) return `${german ? "Ab" : "From"} ${from}`;
  return `${german ? "Seit" : "Since"} ${from}`;
}
