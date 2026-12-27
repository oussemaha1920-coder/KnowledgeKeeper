// The page "Interview": the real interview if Python runs, otherwise the example.
import { useBackend } from "../backend.jsx";
import ExampleInterview from "../ExampleInterview.jsx";
import LiveInterview from "../LiveInterview.jsx";

export default function InterviewPage({ user }) {
  const { mode } = useBackend();

  if (mode === "loading") return <main className="interview" />;
  return mode === "live" ? <LiveInterview /> : <ExampleInterview user={user} />;
}
