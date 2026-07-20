import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import AssumptionWatch from "./App.jsx";

// Last line of defense for LIVE mode: if a model response slips past
// normalization and breaks rendering, show a recoverable message instead
// of a white screen mid screen-share.
class Boundary extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(err) {
    return { err };
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#0A0C0F",
          color: "#E9ECF0",
          fontFamily:
            'ui-monospace, "SF Mono", "Cascadia Code", Consolas, monospace',
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 40,
        }}
      >
        <div style={{ maxWidth: 520, lineHeight: 1.7, fontSize: 13 }}>
          <div style={{ color: "#E8503A", letterSpacing: "0.2em", marginBottom: 12 }}>
            RENDER FAULT
          </div>
          The last result could not be rendered.{" "}
          <button
            onClick={() => window.location.reload()}
            style={{
              color: "#E9ECF0",
              background: "none",
              border: "none",
              textDecoration: "underline",
              cursor: "pointer",
              font: "inherit",
              padding: 0,
            }}
          >
            Reload
          </button>{" "}
          to continue — the assumption bank resets, nothing else is lost.
        </div>
      </div>
    );
  }
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Boundary>
      <AssumptionWatch />
    </Boundary>
  </React.StrictMode>
);
