import { analytics } from "@heycatch/sdk";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./lib/i18n";

const hostname = window.location.hostname.toLowerCase();
if (hostname === "vibe2a.com" || hostname === "www.vibe2a.com") {
  analytics.init({
    projectKey: "hck_pk_q7wWf3EzkxOvpkPlp03pFVkbcrl2MXXg",
    site: "landing",
    install: {
      framework: "vite-react",
      frameworkVersion: "7",
      agent: "replit",
    },
  });
}

createRoot(document.getElementById("root")!).render(<App />);
