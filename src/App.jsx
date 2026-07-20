import { useState, useCallback } from "react";
import {
  C,
  MONO,
  SANS,
  MODEL_VIEW,
  INITIAL_ASSUMPTIONS,
  WIRE,
} from "./data.js";
import {
  runCachedTriage,
  runLiveTriage,
  LIVE_MODEL,
} from "./triage.js";

const KEY_STORAGE = "assumption-watch-api-key";

// ----------------------------- ui bits --------------------------

function Eyebrow({ children, color = C.dim }) {
  return (
    <div
      style={{
        fontFamily: MONO,
        fontSize: 10,
        letterSpacing: "0.18em",
        color,
        textTransform: "uppercase",
      }}
    >
      {children}
    </div>
  );
}

function Tag({ children, color, borderOnly }) {
  return (
    <span
      style={{
        fontFamily: MONO,
        fontSize: 9,
        letterSpacing: "0.12em",
        padding: "2px 6px",
        borderRadius: 3,
        color: borderOnly ? color : C.ink,
        background: borderOnly ? "transparent" : color,
        border: `1px solid ${color}`,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function VerdictStamp({ verdict }) {
  const map = {
    ASSUMPTION_BREAK: { label: "ASSUMPTION BREAK", color: C.breakRed },
    VALUE_UPDATE: { label: "VALUE UPDATE", color: C.updateBlue },
    NO_IMPACT: { label: "NO IMPACT", color: C.noneGray },
  };
  const v = map[verdict] || map.NO_IMPACT;
  return (
    <div
      style={{
        display: "inline-block",
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: 15,
        letterSpacing: "0.14em",
        color: v.color,
        border: `2px solid ${v.color}`,
        padding: "6px 12px",
        borderRadius: 4,
        transform: "rotate(-1.2deg)",
        boxShadow: `0 0 0 1px ${C.ink}, inset 0 0 14px rgba(0,0,0,0.35)`,
      }}
    >
      {v.label}
    </div>
  );
}

function Meter({ value, color }) {
  return (
    <div
      style={{
        height: 6,
        background: C.line,
        borderRadius: 3,
        overflow: "hidden",
        flex: 1,
      }}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          height: "100%",
          background: color,
          transition: "width 500ms ease",
        }}
      />
    </div>
  );
}

function ModeButton({ active, onClick, children, color }) {
  return (
    <button
      onClick={onClick}
      style={{
        fontFamily: MONO,
        fontSize: 10,
        letterSpacing: "0.14em",
        padding: "4px 10px",
        borderRadius: 4,
        border: `1px solid ${active ? color : C.line}`,
        color: active ? C.ink : C.dim,
        background: active ? color : "transparent",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

// ----------------------------- app ------------------------------

export default function AssumptionWatch() {
  const [assumptions, setAssumptions] = useState(INITIAL_ASSUMPTIONS);
  const [cards, setCards] = useState([]); // triage results, newest first
  const [runningId, setRunningId] = useState(null);
  const [customText, setCustomText] = useState("");
  const [error, setError] = useState(null);
  const [mode, setMode] = useState("demo"); // "demo" | "live"
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(KEY_STORAGE) || ""
  );
  const [keyDraft, setKeyDraft] = useState("");

  const saveKey = () => {
    const k = keyDraft.trim();
    if (!k) return;
    localStorage.setItem(KEY_STORAGE, k);
    setApiKey(k);
    setKeyDraft("");
    setError(null);
  };

  const clearKey = () => {
    localStorage.removeItem(KEY_STORAGE);
    setApiKey("");
  };

  const triage = useCallback(
    async (item) => {
      if (runningId) return;
      if (mode === "live" && !apiKey) {
        setError(
          "LIVE mode needs an Anthropic API key — add one in the live engine panel below the header."
        );
        return;
      }
      setError(null);
      setRunningId(item.id);
      try {
        const result =
          mode === "live"
            ? await runLiveTriage(item, assumptions, apiKey)
            : await runCachedTriage(item);
        setCards((prev) => [
          { item, result, ts: Date.now(), engine: mode },
          ...prev,
        ]);
        if (
          result.verdict === "ASSUMPTION_BREAK" &&
          Array.isArray(result.touched)
        ) {
          setAssumptions((prev) =>
            prev.map((a) =>
              result.touched.includes(a.id) ? { ...a, status: "BREACHED" } : a
            )
          );
        }
      } catch (e) {
        setError(
          e?.message ||
            "Triage engine call failed — likely a transient network or parse error. Run it again."
        );
      } finally {
        setRunningId(null);
      }
    },
    [assumptions, runningId, mode, apiKey]
  );

  const triageCustom = () => {
    const text = customText.trim();
    if (!text) return;
    const item = {
      id: `CUSTOM-${Date.now()}`,
      source: "MANUAL ENTRY",
      cadence: "N/A",
      reliability: "UNSPECIFIED",
      realBasis: false,
      headline: text,
    };
    setCustomText("");
    triage(item);
  };

  const resetRegistry = () => {
    setAssumptions(INITIAL_ASSUMPTIONS);
    setCards([]);
    setError(null);
  };

  const manualDisabled = mode === "demo";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.ink,
        color: C.paper,
        fontFamily: SANS,
        padding: "20px 16px 40px",
      }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        {/* ---------------- header ---------------- */}
        <div
          className="flex flex-wrap items-end justify-between gap-3"
          style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 14 }}
        >
          <div>
            <div className="flex items-center gap-3">
              <h1
                style={{
                  fontFamily: SANS,
                  fontWeight: 700,
                  fontSize: 22,
                  letterSpacing: "-0.01em",
                  margin: 0,
                }}
              >
                Assumption Watch
              </h1>
              <Tag color={C.gold} borderOnly>
                SYNTHETIC DEMO
              </Tag>
            </div>
            <div
              style={{
                color: C.muted,
                fontSize: 12.5,
                marginTop: 4,
                maxWidth: 560,
              }}
            >
              For news item N: does it move a number <em>within</em> the model,
              or change the model itself? Surprise vs. structural break — the
              response to each is opposite.
            </div>
          </div>
          <div className="flex flex-col gap-2" style={{ alignItems: "flex-end" }}>
            <div className="flex items-center gap-2">
              <ModeButton
                active={mode === "demo"}
                color={C.gold}
                onClick={() => {
                  setMode("demo");
                  setError(null);
                }}
              >
                DEMO · CACHED
              </ModeButton>
              <ModeButton
                active={mode === "live"}
                color={C.green}
                onClick={() => {
                  setMode("live");
                  setError(null);
                }}
              >
                LIVE · API
              </ModeButton>
            </div>
            <div
              style={{
                fontFamily: MONO,
                fontSize: 10,
                letterSpacing: "0.14em",
                color: C.dim,
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <span>REGISTRY</span>
              <span style={{ color: C.line }}>→</span>
              <span>MAP</span>
              <span style={{ color: C.line }}>→</span>
              <span style={{ color: C.paper }}>CLASSIFY</span>
              <span style={{ color: C.line }}>→</span>
              <span>WEIGH BY BOOK</span>
              <span style={{ color: C.line }}>→</span>
              <span>ACT</span>
            </div>
          </div>
        </div>

        {/* ---------------- live engine panel ---------------- */}
        {mode === "live" && (
          <div
            style={{
              background: C.panel,
              border: `1px solid ${C.line}`,
              borderLeft: `3px solid ${C.green}`,
              borderRadius: 8,
              padding: 14,
              marginTop: 14,
            }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <Eyebrow color={C.green}>
                Live engine · {LIVE_MODEL}
              </Eyebrow>
              {apiKey && (
                <div className="flex items-center gap-2">
                  <span
                    style={{ fontFamily: MONO, fontSize: 10.5, color: C.muted }}
                  >
                    key set · …{apiKey.slice(-4)}
                  </span>
                  <button
                    onClick={clearKey}
                    style={{
                      fontFamily: MONO,
                      fontSize: 9,
                      letterSpacing: "0.1em",
                      color: C.dim,
                      background: "none",
                      border: `1px solid ${C.line}`,
                      borderRadius: 4,
                      padding: "2px 7px",
                      cursor: "pointer",
                    }}
                  >
                    CLEAR KEY
                  </button>
                </div>
              )}
            </div>
            {!apiKey && (
              <div style={{ marginTop: 10 }}>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="password"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveKey()}
                    placeholder="sk-ant-…  (your Anthropic API key)"
                    style={{
                      flex: 1,
                      minWidth: 240,
                      background: C.ink,
                      border: `1px solid ${C.line}`,
                      borderRadius: 6,
                      color: C.paper,
                      fontSize: 12.5,
                      fontFamily: MONO,
                      padding: "8px 10px",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={saveKey}
                    disabled={!keyDraft.trim()}
                    style={{
                      fontFamily: MONO,
                      fontSize: 11,
                      letterSpacing: "0.12em",
                      padding: "8px 14px",
                      borderRadius: 5,
                      border: `1px solid ${C.green}`,
                      color: keyDraft.trim() ? C.green : C.dim,
                      background: "transparent",
                      cursor: keyDraft.trim() ? "pointer" : "default",
                    }}
                  >
                    SAVE KEY
                  </button>
                </div>
              </div>
            )}
            <div style={{ fontSize: 10.5, color: C.dim, marginTop: 8 }}>
              The key stays in this browser (localStorage) and is sent only to
              api.anthropic.com. Use a low-limit key you can revoke. For
              anything beyond a personal demo, proxy the call through a small
              backend instead.
            </div>
          </div>
        )}

        {/* ---------------- columns ---------------- */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          style={{ marginTop: 18 }}
        >
          {/* -------- registry -------- */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div
              style={{
                background: C.panel,
                border: `1px solid ${C.line}`,
                borderRadius: 8,
                padding: 14,
              }}
            >
              <div className="flex items-center justify-between">
                <Eyebrow color={C.gold}>Assumption registry</Eyebrow>
                <button
                  onClick={resetRegistry}
                  style={{
                    fontFamily: MONO,
                    fontSize: 9,
                    letterSpacing: "0.1em",
                    color: C.dim,
                    background: "none",
                    border: `1px solid ${C.line}`,
                    borderRadius: 4,
                    padding: "2px 7px",
                    cursor: "pointer",
                  }}
                >
                  RESET
                </button>
              </div>
              <div style={{ color: C.muted, fontSize: 11.5, margin: "6px 0 10px" }}>
                {MODEL_VIEW.name}
              </div>
              {assumptions.map((a) => {
                const breached = a.status === "BREACHED";
                return (
                  <div
                    key={a.id}
                    style={{
                      borderTop: `1px solid ${C.line}`,
                      padding: "9px 0",
                      opacity: breached ? 1 : 0.92,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 11,
                          color: breached ? C.breakRed : C.gold,
                          fontWeight: 700,
                        }}
                      >
                        {a.id}
                      </span>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: "50%",
                          background: breached ? C.breakRed : C.green,
                          boxShadow: breached ? `0 0 8px ${C.breakRed}` : "none",
                        }}
                      />
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 9,
                          letterSpacing: "0.12em",
                          color: breached ? C.breakRed : C.dim,
                        }}
                      >
                        {a.status}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: breached ? C.paper : C.muted,
                        marginTop: 4,
                        lineHeight: 1.45,
                      }}
                    >
                      {a.text}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* -------- book -------- */}
            <div
              style={{
                background: C.panel,
                border: `1px solid ${C.line}`,
                borderRadius: 8,
                padding: 14,
              }}
            >
              <Eyebrow color={C.updateBlue}>Book (toy)</Eyebrow>
              <div style={{ marginTop: 8 }}>
                {MODEL_VIEW.positions.map((p) => (
                  <div
                    key={p.id}
                    style={{ borderTop: `1px solid ${C.line}`, padding: "8px 0" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ fontFamily: MONO, fontSize: 11, color: C.paper }}
                      >
                        {p.id} · {p.desc}
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-2"
                      style={{ marginTop: 4, flexWrap: "wrap" }}
                    >
                      <Tag
                        color={p.exposure === "HIGH" ? C.breakRed : C.dim}
                        borderOnly
                      >
                        {p.exposure} EXPOSURE
                      </Tag>
                      <span
                        style={{ fontFamily: MONO, fontSize: 9.5, color: C.dim }}
                      >
                        depends: {p.depends.join(" ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 10.5, color: C.dim, marginTop: 8 }}>
                Severity = break × exposure. A breached assumption nobody is
                positioned on is trivia.
              </div>
            </div>
          </div>

          {/* -------- wire -------- */}
          <div className="lg:col-span-4">
            <div
              style={{
                background: C.panel,
                border: `1px solid ${C.line}`,
                borderRadius: 8,
                padding: 14,
              }}
            >
              <Eyebrow>Wire — incoming N (click to triage)</Eyebrow>
              <div style={{ marginTop: 8 }}>
                {WIRE.map((n) => {
                  const running = runningId === n.id;
                  const done = cards.some((c) => c.item.id === n.id);
                  return (
                    <button
                      key={n.id}
                      onClick={() => triage(n)}
                      disabled={!!runningId}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        background: running ? C.panelHi : "transparent",
                        border: "none",
                        borderTop: `1px solid ${C.line}`,
                        padding: "10px 6px",
                        cursor: runningId ? "wait" : "pointer",
                        opacity: done && !running ? 0.55 : 1,
                      }}
                    >
                      <div
                        className="flex items-center gap-2"
                        style={{ flexWrap: "wrap", marginBottom: 5 }}
                      >
                        <Tag color={C.dim} borderOnly>
                          {n.source}
                        </Tag>
                        <Tag color={C.dim} borderOnly>
                          {n.cadence}
                        </Tag>
                        <Tag
                          color={n.reliability === "UNVERIFIED" ? C.gold : C.dim}
                          borderOnly
                        >
                          {n.reliability}
                        </Tag>
                        {n.realBasis && (
                          <Tag color={C.updateBlue} borderOnly>
                            REAL BASIS · FEB 2026
                          </Tag>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 12.5,
                          lineHeight: 1.5,
                          color: C.paper,
                          fontFamily: SANS,
                        }}
                      >
                        {n.headline}
                      </div>
                      {running && (
                        <div
                          style={{
                            fontFamily: MONO,
                            fontSize: 10,
                            letterSpacing: "0.12em",
                            color: C.updateBlue,
                            marginTop: 6,
                          }}
                        >
                          ENGINE RUNNING — MAP · CLASSIFY · WEIGH…
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* custom input */}
              <div
                style={{
                  borderTop: `1px solid ${C.line}`,
                  marginTop: 4,
                  paddingTop: 12,
                }}
              >
                <Eyebrow>Manual entry</Eyebrow>
                <textarea
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  disabled={manualDisabled}
                  placeholder={
                    manualDisabled
                      ? "Manual entry runs a live model call — switch to LIVE · API mode above."
                      : "Paste any headline — e.g. a methodology note, an index rule change, a data print…"
                  }
                  rows={2}
                  style={{
                    width: "100%",
                    marginTop: 8,
                    background: C.ink,
                    border: `1px solid ${C.line}`,
                    borderRadius: 6,
                    color: C.paper,
                    fontSize: 12.5,
                    fontFamily: SANS,
                    padding: "8px 10px",
                    resize: "vertical",
                    outline: "none",
                    opacity: manualDisabled ? 0.55 : 1,
                  }}
                />
                <button
                  onClick={triageCustom}
                  disabled={!!runningId || !customText.trim() || manualDisabled}
                  style={{
                    marginTop: 8,
                    fontFamily: MONO,
                    fontSize: 11,
                    letterSpacing: "0.12em",
                    padding: "7px 14px",
                    borderRadius: 5,
                    border: `1px solid ${C.updateBlue}`,
                    color:
                      runningId || !customText.trim() || manualDisabled
                        ? C.dim
                        : C.updateBlue,
                    background: "transparent",
                    cursor:
                      runningId || !customText.trim() || manualDisabled
                        ? "default"
                        : "pointer",
                  }}
                >
                  RUN TRIAGE
                </button>
              </div>
            </div>
          </div>

          {/* -------- triage output -------- */}
          <div className="lg:col-span-5">
            {error && (
              <div
                style={{
                  border: `1px solid ${C.breakRed}`,
                  background: C.panel,
                  color: C.paper,
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 12.5,
                  marginBottom: 12,
                }}
              >
                {error}
              </div>
            )}

            {cards.length === 0 && !error && (
              <div
                style={{
                  border: `1px dashed ${C.line}`,
                  borderRadius: 8,
                  padding: 28,
                  color: C.dim,
                  fontSize: 13,
                  textAlign: "center",
                }}
              >
                Triage output lands here. Start with the first wire item — the
                Feb 2026 base-year release — and watch A1 flip.
              </div>
            )}

            <div className="flex flex-col gap-3">
              {cards.map(({ item, result, ts, engine }) => {
                const vcolor =
                  result.verdict === "ASSUMPTION_BREAK"
                    ? C.breakRed
                    : result.verdict === "VALUE_UPDATE"
                    ? C.updateBlue
                    : C.noneGray;
                return (
                  <div
                    key={ts}
                    style={{
                      background: C.panel,
                      border: `1px solid ${C.line}`,
                      borderLeft: `3px solid ${vcolor}`,
                      borderRadius: 8,
                      padding: 16,
                    }}
                  >
                    <div
                      className="flex items-center justify-between gap-2"
                      style={{ marginBottom: 8, flexWrap: "wrap" }}
                    >
                      <div
                        style={{
                          fontSize: 11.5,
                          color: C.muted,
                          lineHeight: 1.45,
                          flex: 1,
                          minWidth: 200,
                        }}
                      >
                        {item.headline}
                      </div>
                      {engine === "demo" ? (
                        <Tag color={C.gold} borderOnly>
                          CACHED DEMO VERDICT
                        </Tag>
                      ) : (
                        <Tag color={C.green} borderOnly>
                          LIVE · {LIVE_MODEL}
                        </Tag>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <VerdictStamp verdict={result.verdict} />
                      <div
                        style={{
                          fontFamily: MONO,
                          fontSize: 10,
                          color: C.dim,
                          letterSpacing: "0.1em",
                        }}
                      >
                        TOUCHED:{" "}
                        <span style={{ color: vcolor }}>
                          {(result.touched || []).join(" ") || "—"}
                        </span>
                        {"  ·  "}CONF {Math.round((result.confidence || 0) * 100)}
                        %
                      </div>
                    </div>

                    <div className="flex items-center gap-3" style={{ marginTop: 12 }}>
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 9.5,
                          letterSpacing: "0.14em",
                          color: C.dim,
                        }}
                      >
                        SEVERITY
                      </span>
                      <Meter value={result.severity || 0} color={vcolor} />
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 11,
                          color: vcolor,
                          fontWeight: 700,
                        }}
                      >
                        {result.severity ?? 0}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: 12.5,
                        lineHeight: 1.55,
                        color: C.paper,
                        marginTop: 12,
                      }}
                    >
                      {result.reasoning}
                    </div>

                    {result.trap && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: "8px 10px",
                          borderRadius: 6,
                          background: C.ink,
                          border: `1px solid ${C.line}`,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: MONO,
                            fontSize: 9.5,
                            letterSpacing: "0.14em",
                            color: C.gold,
                          }}
                        >
                          THE TRAP ·{" "}
                        </span>
                        <span style={{ fontSize: 12, color: C.muted }}>
                          {result.trap}
                        </span>
                      </div>
                    )}

                    {Array.isArray(result.positions) &&
                      result.positions.length > 0 && (
                        <div style={{ marginTop: 10 }}>
                          {result.positions.map((p, i) => (
                            <div
                              key={i}
                              style={{
                                fontFamily: MONO,
                                fontSize: 10.5,
                                color: C.muted,
                                padding: "3px 0",
                              }}
                            >
                              <span style={{ color: C.paper }}>{p.id}</span> —{" "}
                              {p.note}
                            </div>
                          ))}
                        </div>
                      )}

                    {result.action && (
                      <div
                        style={{
                          marginTop: 12,
                          fontSize: 12.5,
                          color: C.paper,
                          borderTop: `1px solid ${C.line}`,
                          paddingTop: 10,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: MONO,
                            fontSize: 9.5,
                            letterSpacing: "0.14em",
                            color: C.green,
                          }}
                        >
                          PM ACTION ·{" "}
                        </span>
                        {result.action}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ---------------- footer ---------------- */}
        <div
          style={{
            marginTop: 22,
            borderTop: `1px solid ${C.line}`,
            paddingTop: 10,
            fontSize: 10.5,
            color: C.dim,
            lineHeight: 1.6,
          }}
        >
          All wire items are synthetic demo recreations; items tagged REAL BASIS
          reconstruct actual MoSPI announcements (Feb 2026 base-year revision).
          No live market data. Not investment advice. DEMO mode replays
          pre-authored cached verdicts (deterministic, no network). LIVE mode
          classifies with a real model call per item — outputs vary and require
          human review, which is the point: the tool triages, the PM decides.
        </div>
      </div>
    </div>
  );
}
