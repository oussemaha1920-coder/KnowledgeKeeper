// The start of the website. It puts <App /> into the box "root" of index.html.
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/inter";
import "./styles.css";
import App from "./App.jsx";
import { BackendProvider } from "./backend.jsx";
import { LanguageProvider } from "./language.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <LanguageProvider>
      <BackendProvider>
        <App />
      </BackendProvider>
    </LanguageProvider>
  </BrowserRouter>
);
