import { useState, useCallback, useRef } from "react";
import {
  C,
  MONO,
  SANS,
  MODEL_VIEW,
  INITIAL_ASSUMPTIONS,
  WIRE,
} from "./data.js";
import {
  runDemoPipeline,
  runLivePipeline,
  SCAN_MODEL,
  DEEP_MODEL,
  URGENCY,
} from "./engine.js";

const KEY_STORAGE = "assumption-watch-api-key";

// ----------------------------- atoms -----------------------------

function Eyebrow({ children, color = C.dim }) {
  return (
    <div
      style={{
        fontFamily: MONO,
        fontSize: 10,
        letterSpacing: "0.28em",
        color,
        textTransform: "uppercase",
      }}
    >
      {children}
    </div>
  );
}

function Rule({ margin = "28px 0" }) {
  return <div style={{ borderTop: `1px solid ${C.line}`, margin }} />;
}

function Dot({ color }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 5,
        height: 5,
        borderRadius: "50%",
        background: color,
        flexShrink: 0,
      }}
    />
  );
}

function verdictColor(verdict) {
  if (verdict === "ASSUMPTION_BREAK") return C.red;
  if (verdict === "VALUE_UPDATE") return C.blue;
  return C.gray;
}

function UrgencyChip({ urgency }) {
  const u = URGENCY[urgency] || URGENCY.WAIT_AND_THINK;
  const styles = {
    ACT_NOW: { background: C.red, color: C.bg, border: `1px solid ${C.red}` },
    WAIT_AND_THINK: {
      background: "transparent",
      color: C.gold,
      border: `1px solid ${C.gold}`,
    },
    NO_ACTION: {
      background: "transparent",
      color: C.dim,
      border: `1px solid ${C.line}`,
    },
  };
  return (
    <span
      title={u.hint}
      style={{
        fontFamily: MONO,
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: "0.18em",
        padding: "5px 12px",
        whiteSpace: "nowrap",
        ...styles[urgency],
      }}
    >
      {u.label}
    </span>
  );
}

// ----------------------------- trace -----------------------------

function TraceView({ lines }) {
  if (!lines.length) return null;
  return (
    <div style={{ fontFamily: MONO, fontSize: 11.5, lineHeight: 2.1 }}>
      {lines.map((l) => (
        <div
          key={l.n}
          className={l.pending ? "pending" : undefined}
          style={{ display: "flex", gap: 14, color: l.dim ? C.dim : C.muted }}
        >
          <span style={{ color: C.dim }}>{l.n}</span>
          <span
            style={{
              color: l.dim ? C.dim : C.paper,
              width: 64,
              flexShrink: 0,
              letterSpacing: "0.1em",
            }}
          >
            {l.label}
          </span>
          <span style={{ color: l.final ? verdictColor(l.detail.replace(/ /g, "_")) : undefined }}>
            {l.detail}
            {l.pending ? " …" : ""}
          </span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------- dossier ----------------------------

function Section({ label, children, color = C.dim }) {
  return (
    <div style={{ marginTop: 22 }}>
      <Eyebrow color={color}>{label}</Eyebrow>
      <div style={{ marginTop: 8 }}>{children}</div>
    </div>
  );
}

function Dossier({ entry }) {
  const { item, result, engine, bank } = entry;
  const { scan, escalated, verdict } = result;
  const vcolor = verdictColor(verdict.verdict);
  // `bank` is the assumption state snapshotted when this run finished, so a
  // reopened history entry shows what the run concluded, not today's bank.
  const touchedAssumptions = verdict.touched
    .map((id) => (bank || []).find((a) => a.id === id))
    .filter(Boolean);

  return (
    <div>
      <div className="flex justify-between gap-3" style={{ flexWrap: "wrap" }}>
        <div
          style={{
            fontSize: 15,
            lineHeight: 1.55,
            color: C.paper,
            maxWidth: 620,
            fontFamily: SANS,
          }}
        >
          {item.headline}
        </div>
        <span
          style={{
            fontFamily: MONO,
            fontSize: 9.5,
            letterSpacing: "0.2em",
            color: engine === "demo" ? C.gold : C.green,
            whiteSpace: "nowrap",
            paddingTop: 4,
          }}
        >
          {engine === "demo"
            ? "CACHED DEMO"
            : escalated
            ? `LIVE · ${SCAN_MODEL} → ${DEEP_MODEL}`
            : `LIVE · ${SCAN_MODEL}`}
        </span>
      </div>

      <div
        className="flex items-center justify-between gap-3"
        style={{ marginTop: 20, flexWrap: "wrap" }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.22em",
            color: vcolor,
          }}
        >
          {verdict.verdict.replace(/_/g, " ")}
        </div>
        <UrgencyChip urgency={verdict.urgency} />
      </div>

      <div
        className="flex items-center gap-4"
        style={{
          marginTop: 16,
          fontFamily: MONO,
          fontSize: 10.5,
          color: C.dim,
          letterSpacing: "0.08em",
          flexWrap: "wrap",
        }}
      >
        <div className="flex items-center gap-2" style={{ flex: 1, minWidth: 180 }}>
          <span style={{ letterSpacing: "0.2em" }}>SEVERITY</span>
          <div
            style={{
              flex: 1,
              height: 2,
              background: C.line,
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                width: `${Math.max(0, Math.min(100, verdict.severity))}%`,
                background: vcolor,
                transition: "width 500ms ease",
              }}
            />
          </div>
          <span style={{ color: vcolor, fontWeight: 700 }}>
            {verdict.severity}
          </span>
        </div>
        <span>CONF {Math.round((verdict.confidence || 0) * 100)}%</span>
        <span>
          {escalated ? "ESCALATED · DEEP ENGINE" : "FAST PATH · SCAN ONLY"} ·
          MATERIALITY {scan.materiality.toFixed(2)}
        </span>
      </div>

      {touchedAssumptions.length > 0 && (
        <Section label="Target assumptions">
          {touchedAssumptions.map((a) => {
            const breached = a.status === "BREACHED";
            return (
              <div
                key={a.id}
                className="flex items-baseline gap-2"
                style={{ padding: "5px 0" }}
              >
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 11,
                    fontWeight: 700,
                    color: breached ? C.red : C.paper,
                  }}
                >
                  {a.id}
                </span>
                <span
                  style={{
                    fontSize: 12.5,
                    color: breached ? C.paper : C.muted,
                    lineHeight: 1.5,
                  }}
                >
                  {a.text}
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 9,
                    letterSpacing: "0.15em",
                    color: breached ? C.red : C.dim,
                    whiteSpace: "nowrap",
                  }}
                >
                  {a.status}
                </span>
              </div>
            );
          })}
        </Section>
      )}

      <Section label="Why">
        <div style={{ fontSize: 13, lineHeight: 1.65, color: C.paper, maxWidth: 640 }}>
          {verdict.reasoning}
        </div>
      </Section>

      {verdict.trap && (
        <Section label="The trap" color={C.gold}>
          <div style={{ fontSize: 12.5, lineHeight: 1.6, color: C.muted, maxWidth: 640 }}>
            {verdict.trap}
          </div>
        </Section>
      )}

      {verdict.watch_for.length > 0 && (
        <Section label="Watch for — future news that moves this">
          {verdict.watch_for.map((w, i) => (
            <div
              key={i}
              className="flex gap-2"
              style={{
                fontSize: 12.5,
                lineHeight: 1.6,
                color: C.muted,
                padding: "3px 0",
                maxWidth: 640,
              }}
            >
              <span style={{ color: C.dim, fontFamily: MONO }}>—</span>
              <span>{w}</span>
            </div>
          ))}
        </Section>
      )}

      <Section label="Urgency" color={verdict.urgency === "ACT_NOW" ? C.red : C.dim}>
        <div style={{ fontSize: 12.5, lineHeight: 1.6, color: C.muted, maxWidth: 640 }}>
          {verdict.urgency_why}
        </div>
      </Section>

      <Section label="PM action" color={C.green}>
        <div style={{ fontSize: 13, lineHeight: 1.6, color: C.paper, maxWidth: 640 }}>
          {verdict.action}
        </div>
      </Section>

      {verdict.positions.length > 0 && (
        <div style={{ marginTop: 18 }}>
          {verdict.positions.map((p, i) => (
            <div
              key={i}
              style={{
                fontFamily: MONO,
                fontSize: 10.5,
                color: C.dim,
                padding: "2px 0",
              }}
            >
              <span style={{ color: C.muted }}>{p.id}</span> — {p.note}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ----------------------------- app -------------------------------

export default function AssumptionWatch() {
  const [assumptions, setAssumptions] = useState(INITIAL_ASSUMPTIONS);
  const [mode, setMode] = useState("demo"); // "demo" | "live"
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(KEY_STORAGE) || ""
  );
  const [keyDraft, setKeyDraft] = useState("");
  const [runningId, setRunningId] = useState(null);
  const [trace, setTrace] = useState([]);
  const [active, setActive] = useState(null);
  const [history, setHistory] = useState([]);
  const [customText, setCustomText] = useState("");
  const [error, setError] = useState(null);
  // Bumped by RESET: an in-flight run whose epoch no longer matches becomes
  // inert instead of resurrecting trace/history/bank state after the reset.
  const epochRef = useRef(0);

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

  const run = useCallback(
    async (item) => {
      if (runningId) return false;
      if (mode === "live" && !apiKey) {
        setError("LIVE mode needs an Anthropic API key — add one next to the mode toggle.");
        return false;
      }
      const epoch = epochRef.current;
      setError(null);
      setActive(null);
      setRunningId(item.id);

      const lines = [];
      const onStage = (s) => {
        if (epochRef.current !== epoch) return;
        const i = lines.findIndex((l) => l.n === s.n);
        if (i >= 0) lines[i] = s;
        else lines.push(s);
        setTrace([...lines]);
      };
      setTrace([]);

      try {
        const result =
          mode === "live"
            ? await runLivePipeline(item, assumptions, apiKey, onStage)
            : await runDemoPipeline(item, onStage);
        if (epochRef.current !== epoch) return false;
        const broke =
          result.verdict.verdict === "ASSUMPTION_BREAK" &&
          result.verdict.touched.length > 0;
        const nextAssumptions = broke
          ? assumptions.map((a) =>
              result.verdict.touched.includes(a.id)
                ? { ...a, status: "BREACHED" }
                : a
            )
          : assumptions;
        const entry = {
          item,
          result,
          engine: mode,
          ts: Date.now(),
          trace: lines,
          bank: nextAssumptions,
        };
        if (broke) setAssumptions(nextAssumptions);
        setActive(entry);
        setHistory((prev) => [entry, ...prev]);
        return true;
      } catch (e) {
        if (epochRef.current === epoch) {
          setError(e?.message || "Engine call failed — run it again.");
          setTrace([]);
        }
        return false;
      } finally {
        if (epochRef.current === epoch) setRunningId(null);
      }
    },
    [assumptions, runningId, mode, apiKey]
  );

  const runCustom = async () => {
    const text = customText.trim();
    if (!text) return;
    const ok = await run({
      id: `CUSTOM-${Date.now()}`,
      source: "MANUAL ENTRY",
      cadence: "N/A",
      reliability: "UNSPECIFIED",
      realBasis: false,
      headline: text,
    });
    // Keep the typed headline if the run failed so it isn't lost to a
    // missing key, 401, or network error.
    if (ok) setCustomText("");
  };

  const reset = () => {
    epochRef.current += 1; // orphan any in-flight run
    setRunningId(null);
    setAssumptions(INITIAL_ASSUMPTIONS);
    setTrace([]);
    setActive(null);
    setHistory([]);
    setError(null);
  };

  const openHistory = (entry) => {
    if (runningId) return;
    setActive(entry);
    setTrace(entry.trace);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        color: C.paper,
        fontFamily: SANS,
        padding: "48px 28px 80px",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        {/* ---------------- header ---------------- */}
        <div className="flex justify-between items-baseline gap-3" style={{ flexWrap: "wrap" }}>
          <div className="flex items-baseline gap-3">
            <span
              style={{
                fontFamily: MONO,
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: "0.35em",
              }}
            >
              ASSUMPTION&nbsp;WATCH
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 9.5,
                letterSpacing: "0.2em",
                color: C.gold,
              }}
            >
              SYNTHETIC DEMO
            </span>
          </div>
          <div className="flex items-center gap-4">
            {["demo", "live"].map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                style={{
                  fontFamily: MONO,
                  fontSize: 11,
                  letterSpacing: "0.22em",
                  color: mode === m ? C.paper : C.dim,
                  borderBottom:
                    mode === m ? `1px solid ${C.paper}` : "1px solid transparent",
                  paddingBottom: 2,
                }}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            color: C.muted,
            fontSize: 13,
            marginTop: 14,
            maxWidth: 620,
            lineHeight: 1.6,
          }}
        >
          For news item N: does it move a number <em>within</em> the model, or
          change the model itself? A cheap scan reads the whole assumption
          bank; only material items earn the deep engine.
        </div>

        {/* ---------------- live key row ---------------- */}
        {mode === "live" && (
          <div style={{ marginTop: 18 }}>
            {apiKey ? (
              <div
                className="flex items-center gap-3"
                style={{ fontFamily: MONO, fontSize: 10.5, color: C.dim }}
              >
                <span style={{ color: C.green }}>●</span>
                <span>
                  key …{apiKey.slice(-4)} · scan {SCAN_MODEL} · deep {DEEP_MODEL}
                </span>
                <button
                  onClick={clearKey}
                  style={{ color: C.dim, textDecoration: "underline" }}
                >
                  clear
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3" style={{ flexWrap: "wrap" }}>
                  <input
                    type="password"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveKey()}
                    placeholder="sk-ant-…  your Anthropic API key"
                    style={{
                      flex: 1,
                      minWidth: 260,
                      maxWidth: 420,
                      background: C.field,
                      border: `1px solid ${C.line}`,
                      color: C.paper,
                      fontSize: 12,
                      fontFamily: MONO,
                      padding: "9px 12px",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={saveKey}
                    disabled={!keyDraft.trim()}
                    style={{
                      fontFamily: MONO,
                      fontSize: 10.5,
                      letterSpacing: "0.2em",
                      color: keyDraft.trim() ? C.green : C.dim,
                      border: `1px solid ${keyDraft.trim() ? C.green : C.line}`,
                      padding: "9px 16px",
                      cursor: keyDraft.trim() ? "pointer" : "default",
                    }}
                  >
                    SAVE
                  </button>
                </div>
                <div style={{ fontSize: 10.5, color: C.dim, marginTop: 8, maxWidth: 560 }}>
                  Stays in this browser (localStorage); sent only to
                  api.anthropic.com. Use a low-limit key you can revoke — for
                  anything beyond a personal demo, proxy through a backend.
                </div>
              </div>
            )}
          </div>
        )}

        <Rule margin="30px 0 0" />

        {/* ---------------- layout ---------------- */}
        <div className="layout" style={{ marginTop: 36 }}>
          {/* -------- rail: bank + book -------- */}
          <div>
            <div className="flex items-center justify-between">
              <Eyebrow>Bank · {assumptions.length} assumptions</Eyebrow>
              <button
                onClick={reset}
                style={{
                  fontFamily: MONO,
                  fontSize: 9.5,
                  letterSpacing: "0.15em",
                  color: C.dim,
                }}
              >
                RESET
              </button>
            </div>
            <div style={{ marginTop: 14 }}>
              {assumptions.map((a) => {
                const breached = a.status === "BREACHED";
                return (
                  <div
                    key={a.id}
                    title={a.text}
                    className="flex items-center gap-2"
                    style={{ padding: "6px 0" }}
                  >
                    <span
                      style={{
                        fontFamily: MONO,
                        fontSize: 10.5,
                        fontWeight: 700,
                        width: 22,
                        color: breached ? C.red : C.muted,
                      }}
                    >
                      {a.id}
                    </span>
                    <Dot color={breached ? C.red : C.line} />
                    <span
                      style={{
                        fontSize: 12,
                        color: breached ? C.paper : C.muted,
                        flex: 1,
                      }}
                    >
                      {a.short}
                    </span>
                    {breached && (
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 8.5,
                          letterSpacing: "0.15em",
                          color: C.red,
                        }}
                      >
                        BREACHED
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 36 }}>
              <Eyebrow>Book · toy</Eyebrow>
              <div style={{ marginTop: 14 }}>
                {MODEL_VIEW.positions.map((p) => (
                  <div key={p.id} style={{ padding: "7px 0" }}>
                    <div
                      style={{ fontFamily: MONO, fontSize: 11, color: C.paper }}
                    >
                      {p.id}{" "}
                      <span style={{ color: C.muted, fontFamily: SANS, fontSize: 12 }}>
                        {p.desc}
                      </span>
                    </div>
                    <div
                      style={{
                        fontFamily: MONO,
                        fontSize: 9.5,
                        color: p.exposure === "HIGH" ? C.red : C.dim,
                        marginTop: 3,
                        letterSpacing: "0.08em",
                      }}
                    >
                      {p.exposure}{" "}
                      <span style={{ color: C.dim }}>
                        · {p.depends.join(" ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 10.5, color: C.dim, marginTop: 12, lineHeight: 1.6 }}>
                Severity = break × exposure. A breached assumption nobody is
                positioned on is trivia.
              </div>
            </div>
          </div>

          {/* -------- main: wire + trace + dossier -------- */}
          <div>
            <Eyebrow>Wire · incoming N — click to triage</Eyebrow>
            <div style={{ marginTop: 10 }}>
              {WIRE.map((n) => {
                const running = runningId === n.id;
                const done = history.some((h) => h.item.id === n.id);
                return (
                  <button
                    key={n.id}
                    className="wire-row"
                    onClick={() => run(n)}
                    disabled={!!runningId}
                    style={{
                      display: "block",
                      width: "100%",
                      borderTop: `1px solid ${C.line}`,
                      padding: "12px 8px",
                      cursor: runningId ? "wait" : "pointer",
                      opacity: done && !running ? 0.45 : 1,
                      background: running ? C.field : undefined,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: MONO,
                        fontSize: 9.5,
                        letterSpacing: "0.14em",
                        color: n.reliability === "UNVERIFIED" ? C.gold : C.dim,
                        marginBottom: 5,
                      }}
                    >
                      {n.source} · {n.reliability}
                      {n.realBasis && (
                        <span style={{ color: C.blue }}>
                          {" "}
                          · REAL BASIS FEB 2026
                        </span>
                      )}
                      {running && (
                        <span className="pending" style={{ color: C.paper }}>
                          {" "}
                          · RUNNING
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        lineHeight: 1.55,
                        color: C.paper,
                        fontFamily: SANS,
                      }}
                    >
                      {n.headline}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* manual entry */}
            <div
              style={{
                borderTop: `1px solid ${C.line}`,
                marginTop: 0,
                paddingTop: 14,
              }}
            >
              <div className="flex gap-3" style={{ flexWrap: "wrap" }}>
                <input
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && mode === "live" && runCustom()}
                  disabled={mode === "demo"}
                  placeholder={
                    mode === "demo"
                      ? "manual entry runs a live model call — switch to LIVE"
                      : "paste any headline and run it through the pipeline…"
                  }
                  style={{
                    flex: 1,
                    minWidth: 240,
                    background: C.field,
                    border: `1px solid ${C.line}`,
                    color: C.paper,
                    fontSize: 12.5,
                    fontFamily: SANS,
                    padding: "9px 12px",
                    outline: "none",
                    opacity: mode === "demo" ? 0.5 : 1,
                  }}
                />
                <button
                  onClick={runCustom}
                  disabled={!!runningId || !customText.trim() || mode === "demo"}
                  style={{
                    fontFamily: MONO,
                    fontSize: 10.5,
                    letterSpacing: "0.2em",
                    padding: "9px 16px",
                    border: `1px solid ${
                      runningId || !customText.trim() || mode === "demo"
                        ? C.line
                        : C.blue
                    }`,
                    color:
                      runningId || !customText.trim() || mode === "demo"
                        ? C.dim
                        : C.blue,
                    cursor:
                      runningId || !customText.trim() || mode === "demo"
                        ? "default"
                        : "pointer",
                  }}
                >
                  RUN
                </button>
              </div>
            </div>

            {/* error */}
            {error && (
              <div
                style={{
                  marginTop: 24,
                  fontSize: 12.5,
                  color: C.red,
                  fontFamily: MONO,
                }}
              >
                {error}
              </div>
            )}

            {/* trace */}
            {trace.length > 0 && (
              <div style={{ marginTop: 32 }}>
                <Eyebrow>Pipeline</Eyebrow>
                <div style={{ marginTop: 10 }}>
                  <TraceView lines={trace} />
                </div>
              </div>
            )}

            {/* dossier */}
            {active && (
              <div style={{ marginTop: 32 }}>
                <Rule margin="0 0 28px" />
                <Dossier entry={active} />
              </div>
            )}

            {!active && !trace.length && !error && (
              <div
                style={{
                  marginTop: 40,
                  color: C.dim,
                  fontSize: 12.5,
                  lineHeight: 1.7,
                }}
              >
                The dossier lands here. Start with the first wire item — the
                Feb 2026 base-year release — and watch the pipeline escalate,
                the verdict stamp, and A1 flip in the bank.
              </div>
            )}

            {/* history */}
            {history.length > 1 && (
              <div style={{ marginTop: 40 }}>
                <Eyebrow>History</Eyebrow>
                <div style={{ marginTop: 8 }}>
                  {history.map((h) => (
                    <button
                      key={h.ts}
                      className="history-row"
                      onClick={() => openHistory(h)}
                      style={{
                        display: "flex",
                        gap: 14,
                        alignItems: "baseline",
                        width: "100%",
                        borderTop: `1px solid ${C.line}`,
                        padding: "9px 8px",
                        opacity: active?.ts === h.ts ? 1 : 0.7,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 9,
                          letterSpacing: "0.15em",
                          color: h.engine === "demo" ? C.gold : C.green,
                          whiteSpace: "nowrap",
                          width: 34,
                          flexShrink: 0,
                        }}
                      >
                        {h.engine === "demo" ? "DEMO" : "LIVE"}
                      </span>
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 10,
                          letterSpacing: "0.1em",
                          color: verdictColor(h.result.verdict.verdict),
                          whiteSpace: "nowrap",
                        }}
                      >
                        {h.result.verdict.verdict.replace(/_/g, " ")}
                      </span>
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 10,
                          color: C.dim,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {URGENCY[h.result.verdict.urgency]?.label}
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          color: C.muted,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        {h.item.headline}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ---------------- footer ---------------- */}
        <Rule margin="56px 0 0" />
        <div
          style={{
            marginTop: 14,
            fontSize: 10.5,
            color: C.dim,
            lineHeight: 1.7,
            maxWidth: 720,
          }}
        >
          All wire items are synthetic recreations; items tagged REAL BASIS
          reconstruct actual MoSPI announcements (Feb 2026 base-year revision).
          No live market data. Not investment advice. DEMO replays pre-authored
          cached runs — deterministic, no network. LIVE runs a real scan
          ({SCAN_MODEL}) on every item and escalates material ones to a deep
          engine ({DEEP_MODEL}); outputs vary and require human review, which
          is the point: the tool triages, the PM decides.
        </div>
      </div>
    </div>
  );
}
