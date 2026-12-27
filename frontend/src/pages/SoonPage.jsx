// A placeholder for pages that we have not built yet.
import { useLocation } from "react-router-dom";

export default function SoonPage({ title }) {
  const { state } = useLocation();

  return (
    <main className="card soon">
      <h1>{title}</h1>
      {state?.question && <p className="lead">Ihre Frage: {state.question}</p>}
      <p>Diese Seite bauen wir als Nächstes.</p>
    </main>
  );
}
