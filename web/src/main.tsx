import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilos/tokens.css";
import App from "./App";
import { iniciarMotor } from "./lib/api";

iniciarMotor();

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
