// Python is not running (yet). backend.jsx tries again every two seconds, so this page disappears by itself.
import { useLanguage } from "../language.jsx";

export default function OfflinePage() {
  const { t } = useLanguage();

  return (
    <main className="login">
      <section className="login-card" role="status">
        <img src="/icon.svg" alt="" width="64" height="64" />
        <h1>{t("Gleich geht es los", "Almost ready")}</h1>
        <p className="lead thinking">
          {t("KnowledgeKeeper startet …", "KnowledgeKeeper is starting …")}
        </p>
        <p className="small">
          {t(
            "Dauert es länger als 10 Sekunden? Dann starten Sie KnowledgeKeeper noch einmal.",
            "Does it take longer than 10 seconds? Then start KnowledgeKeeper again."
          )}
        </p>
      </section>
    </main>
  );
}
