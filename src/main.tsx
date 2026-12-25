import "@fontsource-variable/figtree";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./estilo.css";

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);
