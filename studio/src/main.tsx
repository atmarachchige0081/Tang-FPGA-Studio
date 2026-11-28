import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@xyflow/react/dist/style.css";
import "./styles/global.css";
import { App } from "./App";
import { readStoredTheme } from "./store/workbench";

const preferredTheme = readStoredTheme();
document.documentElement.dataset.theme = preferredTheme === "system"
  ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
  : preferredTheme;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
