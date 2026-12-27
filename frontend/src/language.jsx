// The two languages of the website.
// Every text exists twice. t() picks the right one:
//   t("Abmelden", "Sign out")               for texts inside a page
//   t({ de: "Reinigung", en: "Cleaning" })  for texts that come from the data
import { createContext, useContext, useEffect, useState } from "react";

const LanguageContext = createContext(null);

export function pick(text, language) {
  return text && typeof text === "object" ? text[language] : text;
}

export function LanguageProvider({ children }) {
  // The browser remembers the choice. German is the default.
  const [language, setLanguage] = useState(() => localStorage.getItem("language") || "de");

  useEffect(() => {
    localStorage.setItem("language", language);
    document.documentElement.lang = language;
  }, [language]);

  function t(text, english) {
    return english === undefined ? pick(text, language) : language === "en" ? english : text;
  }

  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageButton() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="languages" role="group" aria-label="Sprache / Language">
      {["de", "en"].map((code) => (
        <button key={code} aria-pressed={code === language} onClick={() => setLanguage(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
