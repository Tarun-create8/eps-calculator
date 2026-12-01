import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import { MissionProvider } from "./state";
import App from "./App";
import "./style.css";
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MissionProvider>
      <App />
    </MissionProvider>
  </StrictMode>,
);
