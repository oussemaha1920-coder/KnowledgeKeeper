// A short text for every page that cannot reach Python.
import { useLanguage } from "./language.jsx";

export default function Offline() {
  const { t } = useLanguage();

  return (
    <p className="warning" role="status">
      {t("Die App läuft nicht. Starten Sie KnowledgeKeeper noch einmal.", "The app is not running. Start KnowledgeKeeper again.")}
    </p>
  );
}
