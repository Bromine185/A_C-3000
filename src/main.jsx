import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import AssumptionWatch from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AssumptionWatch />
  </React.StrictMode>
);
