import { MODEL_VIEW, INITIAL_ASSUMPTIONS } from "./data.js";

// ---------------------------------------------------------------
// Two-stage triage engine.
//
//   01 INGEST   headline + source metadata received
//   02 SCAN     cheap pass over the whole assumption bank — which
//               assumptions does N even touch, and how hard?
//   03 WEIGH    materiality vs threshold: is this worth real thought?
//   04 DEEP     only if material — a heavyweight model interrogates
//               both the story AND the assumptions
//   05 VERDICT  the dossier: verdict, target assumptions, severity,
//               the trap, watch-for tripwires, urgency of action
//
// DEMO mode replays pre-authored deterministic runs (no network).
// LIVE mode makes real Messages API calls with the user's key:
// a fast model for SCAN, an escalation to the capable model for DEEP.
// ---------------------------------------------------------------

export const SCAN_MODEL = "claude-haiku-4-5";
export const DEEP_MODEL = "claude-opus-4-8";
export const MATERIALITY_THRESHOLD = 0.6;

export const URGENCY = {
  ACT_NOW: { label: "ACT NOW", hint: "trade / hedge before the market reprices" },
  WAIT_AND_THINK: { label: "WAIT — THINK", hint: "no forced trade; the edge is in the re-estimate" },
  NO_ACTION: { label: "NO ACTION", hint: "log it and move on" },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------ cached demo runs -----------------------
// Deterministic, hand-authored. Labeled CACHED in the UI so they are
// never mistaken for live model output.

export const CACHED_RUNS = {
  N1: {
    scan: {
      matches: [
        { id: "A1", score: 0.94 },
        { id: "A3", score: 0.38 },
        { id: "A8", score: 0.31 },
      ],
      materiality: 0.91,
      note: "regime language detected: 'base year', 'double deflation' — this is about the ruler, not the reading",
    },
    escalated: true,
    verdict: {
      verdict: "ASSUMPTION_BREAK",
      touched: ["A1"],
      confidence: 0.95,
      severity: 85,
      reasoning:
        "The measurement regime itself changed: a new base year and a switch to double deflation mean the revised 7.1% is printed on a different ruler than the 6.5% it replaces. Every backtest and trend estimate keyed to the old series loses comparability. The story is credible — primary official release — so the risk is misreading, not misinformation.",
      trap: "Reading 6.5% → 7.1% as a growth acceleration and positioning for a hawkish repricing, when the number moved because the methodology changed, not the economy.",
      watch_for: [
        "Back-series publication — does the new base get a comparable history?",
        "First quarterly print on the 2022-23 base vs old-series consensus",
        "RBI communication citing new-series growth — does the reaction function re-anchor?",
      ],
      urgency: "WAIT_AND_THINK",
      urgency_why:
        "Nothing forces a trade this hour — the danger is trading the optical acceleration. The edge is re-estimating trend on the new series before consensus does.",
      action:
        "Freeze growth-sensitive inputs until the back-series is published, then re-estimate trend growth before re-risking P1.",
      positions: [
        {
          id: "P1",
          note: "high-exposure duration long keyed to trend-growth inputs that depend on A1",
        },
      ],
    },
  },
  N2: {
    scan: {
      matches: [{ id: "A1", score: 0.58 }],
      materiality: 0.24,
      note: "routine cadence print, no methodology language — a reading on the existing ruler",
    },
    escalated: false,
    verdict: {
      verdict: "VALUE_UPDATE",
      touched: ["A1"],
      confidence: 0.9,
      severity: 30,
      reasoning:
        "An ordinary quarterly print inside the existing measurement regime. A 0.2pp miss versus consensus updates the growth estimate; it says nothing about how growth is measured. A1 holds.",
      trap: "Treating a routine 0.2pp miss as a regime signal — same topic as a base-year change, opposite category.",
      watch_for: [
        "Revisions to this print at the next release",
        "Two consecutive misses in the same direction — a trend question, not noise",
      ],
      urgency: "NO_ACTION",
      urgency_why:
        "A 0.2pp miss is inside normal revision noise; the model reprices this on its own.",
      action: "Update the growth nowcast; no registry change, no structural action.",
      positions: [
        { id: "P1", note: "marginal — one soft print nudges the easing path" },
      ],
    },
  },
  N3: {
    scan: {
      matches: [
        { id: "A2", score: 0.95 },
        { id: "A3", score: 0.52 },
      ],
      materiality: 0.89,
      note: "re-basing of the series the policy target is measured against — regime change with a date on it",
    },
    escalated: true,
    verdict: {
      verdict: "ASSUMPTION_BREAK",
      touched: ["A2"],
      confidence: 0.9,
      severity: 90,
      reasoning:
        "The inflation series the RBI's 4% target is measured against is being re-based with new basket weights. Printed CPI can shift level with no change in underlying prices — that breaks comparability for A2 and muddies how the market reads A3's reaction function on the first new-basket print.",
      trap: "Assuming the first print on the new basket is comparable to the old series — a lower food weight could mechanically print 'disinflation' the RBI will look through but the market may not.",
      watch_for: [
        "Publication of the new basket weights — size of the food-weight cut",
        "Linked/spliced series methodology note from MoSPI",
        "RBI language on target continuity across the series change",
      ],
      urgency: "ACT_NOW",
      urgency_why:
        "P2's rate path runs through the series being retired — the RBI reacts to printed CPI. De-risk or buy optionality before the first re-based print becomes a known risk event the market front-runs.",
      action:
        "Trim P2 or hedge into the first new-basket print; map the old-vs-new wedge before it lands.",
      positions: [
        {
          id: "P2",
          note: "high-exposure OIS receiver whose policy-path pricing rides on how the RBI reads the re-based CPI",
        },
      ],
    },
  },
  N4: {
    scan: {
      matches: [{ id: "A3", score: 0.88 }],
      materiality: 0.31,
      note: "strong match on A3 but the language is confirmatory — target retained, data-dependence reiterated",
    },
    escalated: false,
    verdict: {
      verdict: "VALUE_UPDATE",
      touched: ["A3"],
      confidence: 0.85,
      severity: 35,
      reasoning:
        "A rate decision made inside the stated framework — the statement explicitly retains the 4% target and data-dependence. This is the reaction function operating as specified: it updates the policy-path estimate, not the function.",
      trap: "Reading a cut as a change in the reaction function rather than the function doing exactly what A3 says it does.",
      watch_for: [
        "Dissents in the minutes",
        "Any shift in target-band language",
        "Liquidity operations diverging from the stated stance",
      ],
      urgency: "NO_ACTION",
      urgency_why:
        "Framework confirmed; the book is already positioned for the easing bias.",
      action: "Mark the easing path forward on the curve; registry unchanged.",
      positions: [
        { id: "P2", note: "received OIS benefits directly from the cut" },
        { id: "P1", note: "duration long carried by the confirmed easing bias" },
      ],
    },
  },
  N5: {
    scan: {
      matches: [{ id: "A1", score: 0.55 }],
      materiality: 0.08,
      note: "topical match on A1 but source fails the reliability gate — unverified, no method detail",
    },
    escalated: false,
    verdict: {
      verdict: "NO_IMPACT",
      touched: [],
      confidence: 0.9,
      severity: 5,
      reasoning:
        "Unverified social content with no methodological detail. It asserts something about A1's integrity but supplies nothing that could be acted on. Killed at the scan stage on source reliability — the deep engine is not spent on noise.",
      trap: "Letting an unverifiable viral claim leak into positioning — acting on noise is negative expectancy.",
      watch_for: [
        "Named economists or press replicating the claim with method detail",
        "An official rebuttal — sometimes the tell that something is there",
      ],
      urgency: "NO_ACTION",
      urgency_why: "No tradeable information content.",
      action: "Log and monitor; escalate only if corroborated by a credible source.",
      positions: [],
    },
  },
  N6: {
    scan: {
      matches: [{ id: "A5", score: 0.86 }],
      materiality: 0.64,
      note: "direct hit on the flow assumption; a consultation is ambiguous by nature — worth real thought",
    },
    escalated: true,
    verdict: {
      verdict: "NO_IMPACT",
      touched: ["A5"],
      confidence: 0.7,
      severity: 25,
      reasoning:
        "A consultation is not a rule change — A5 still holds today, so nothing in the registry flips. But interrogated properly, the flow assumption now carries a dated expiry risk: if the cap is adopted, this becomes a break with high exposure through P1's index flows.",
      trap: "Filing this under 'no impact' and forgetting it — the assumption holds, but it now has a date on which it might stop holding.",
      watch_for: [
        "Consultation deadline and outcome announcement",
        "Index-provider FAQ hinting at cap size",
        "Peer-country weight caps used as precedent",
      ],
      urgency: "WAIT_AND_THINK",
      urgency_why:
        "No rule changed today, so there is nothing to trade — but think through the exit before the outcome date, not after it.",
      action:
        "Tripwire the consultation outcome; pre-compute P1's flow sensitivity to a country-weight cap.",
      positions: [
        { id: "P1", note: "index-inclusion flows underpin the duration long" },
      ],
    },
  },
};

// ------------------------ demo pipeline --------------------------

export async function runDemoPipeline(item, onStage) {
  const run = CACHED_RUNS[item.id];
  if (!run) {
    throw new Error(
      "No cached run for this item — switch to LIVE mode to triage it."
    );
  }
  const { scan, escalated, verdict } = run;
  const bankSize = INITIAL_ASSUMPTIONS.length;

  await wait(250);
  onStage({
    n: "01",
    label: "INGEST",
    detail: `${item.source} · ${item.reliability} · cadence ${item.cadence}`,
  });

  await wait(750);
  onStage({
    n: "02",
    label: "SCAN",
    detail: `bank of ${bankSize} · matched ${
      scan.matches.map((m) => `${m.id} ${m.score.toFixed(2)}`).join(" · ") ||
      "none"
    }`,
  });

  await wait(500);
  onStage({
    n: "03",
    label: "WEIGH",
    detail: `materiality ${scan.materiality.toFixed(2)} · threshold ${MATERIALITY_THRESHOLD.toFixed(
      2
    )} → ${escalated ? "ESCALATE" : "FAST PATH"}`,
  });

  if (escalated) {
    await wait(1400);
    onStage({
      n: "04",
      label: "DEEP",
      detail: "interrogating story + assumptions (demo replay)",
    });
  } else {
    await wait(250);
    onStage({
      n: "04",
      label: "DEEP",
      detail: "skipped — below materiality threshold",
      dim: true,
    });
  }

  await wait(350);
  onStage({
    n: "05",
    label: "VERDICT",
    detail: verdict.verdict.replace(/_/g, " "),
    final: true,
  });

  return { scan, escalated, verdict };
}

// ------------------------ live pipeline --------------------------

function bankPayload(assumptions) {
  return {
    model_view: MODEL_VIEW.name,
    positions: MODEL_VIEW.positions,
    assumption_bank: assumptions.map((a) => ({
      id: a.id,
      text: a.text,
      status: a.status,
    })),
  };
}

function newsPayload(item) {
  return {
    headline: item.headline,
    source: item.source,
    cadence: item.cadence,
    reliability: item.reliability,
  };
}

const VERDICT_SHAPE = `{
  "verdict": "VALUE_UPDATE" | "ASSUMPTION_BREAK" | "NO_IMPACT",
  "touched": ["A1"],
  "confidence": 0.0-1.0,
  "severity": 0-100,
  "reasoning": "max 3 sentences",
  "trap": "one sentence: the plausible-but-wrong naive reading of this news",
  "watch_for": ["2-4 short future-news tripwires that would confirm, escalate, or kill this read"],
  "urgency": "ACT_NOW" | "WAIT_AND_THINK" | "NO_ACTION",
  "urgency_why": "one sentence: why trade now, or why waiting is the edge",
  "action": "one imperative sentence for the PM",
  "positions": [{"id": "P1", "note": "why affected, one clause"}]
}`;

function scanPrompt(item, assumptions) {
  return `You are the SCAN stage of "Assumption Watch", a two-stage assumption-surveillance engine for a fixed-income macro PM. You are the cheap, fast pass that runs on every headline; a far more capable DEEP stage only runs if you flag the item as material.

CONTEXT (JSON):
${JSON.stringify({ ...bankPayload(assumptions), news: newsPayload(item) }, null, 2)}

TASK:
1. Scan the whole assumption bank. Score how strongly this news touches each assumption (only include scores >= 0.2).
2. Judge materiality 0-1: how much does this news threaten to CHANGE an assumption (vs merely update a number within one)? Unreliable sources cap materiality low. Confirmatory news (framework restated, decision inside the stated rules) is low materiality even when the topic match is strong.
3. Give a provisional verdict in case the deep stage is skipped.

Definitions:
- VALUE_UPDATE: a number moved WITHIN the existing measurement regime. Assumptions hold; update estimates.
- ASSUMPTION_BREAK: the measurement method, data-generating process, or rules THEMSELVES changed. History and backtests lose comparability for the touched assumptions.
- NO_IMPACT: touches no bank assumption, or source is too unreliable to act on (say so).
Severity rule: scale 0-100 by the exposure of positions whose "depends" include a touched assumption.

Respond with ONLY a JSON object, no markdown fences, no preamble:
{
  "matches": [{"id": "A1", "score": 0.0-1.0}],
  "materiality": 0.0-1.0,
  "note": "one line: what the scan saw",
  "provisional": ${VERDICT_SHAPE}
}`;
}

function deepPrompt(item, assumptions, scan) {
  return `You are the DEEP stage of "Assumption Watch", an assumption-surveillance engine for a fixed-income macro PM. The cheap SCAN stage flagged this news as material; your job is to interrogate harder before the PM acts.

CONTEXT (JSON):
${JSON.stringify(
    {
      ...bankPayload(assumptions),
      news: newsPayload(item),
      scan_stage_output: {
        matches: scan.matches,
        materiality: scan.materiality,
        note: scan.note,
      },
    },
    null,
    2
  )}

INTERROGATE BOTH SIDES:
- The story: is the source authoritative for this claim? What is the naive misreading? Could the headline be technically true but practically misleading? What would falsify it?
- The assumptions: for each candidate the scan matched, does this news change the assumption ITSELF (measurement method, data-generating process, rules) or just a value within it? What exactly breaks, and what survives?

Definitions:
- VALUE_UPDATE: a number moved WITHIN the existing measurement regime. Assumptions hold; update estimates.
- ASSUMPTION_BREAK: the measurement method, data-generating process, or rules THEMSELVES changed. History and backtests lose comparability for the touched assumptions.
- NO_IMPACT: touches no bank assumption, or the change has not actually happened yet (a consultation is not a rule change) — but say what would make it one.
Severity rule: scale 0-100 by the exposure of positions whose "depends" include a touched assumption. A break nobody is positioned on is trivia.
Urgency rule: ACT_NOW only when waiting has a cost (a known repricing event, a crowded exit); WAIT_AND_THINK when the edge is in re-estimating before consensus; NO_ACTION when the book is already right.

Respond with ONLY a JSON object, no markdown fences, no preamble:
${VERDICT_SHAPE}`;
}

async function callModel(model, prompt, apiKey, maxTokens) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      // Required opt-in for calling the Messages API from a browser.
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const err = await response.json();
      if (err?.error?.message) detail = err.error.message;
    } catch {
      // keep the HTTP status as the detail
    }
    if (response.status === 401) throw new Error(`API key rejected (401): ${detail}`);
    if (response.status === 429)
      throw new Error("Rate limited (429) — wait a moment and retry.");
    throw new Error(`Engine call failed: ${detail}`);
  }

  const data = await response.json();
  if (data.stop_reason === "max_tokens") {
    throw new Error(
      "Model output was truncated at the token limit — run it again."
    );
  }
  const text = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  const clean = text.replace(/```json|```/gi, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("Model returned no JSON — run it again.");
  }
  try {
    return JSON.parse(clean.slice(start, end + 1));
  } catch {
    throw new Error(
      "Could not parse the model's response as JSON — run it again."
    );
  }
}

const asString = (v, fallback = "") => (typeof v === "string" ? v : fallback);

function normalizeVerdict(v) {
  const out = { ...(v && typeof v === "object" ? v : {}) };
  if (!["VALUE_UPDATE", "ASSUMPTION_BREAK", "NO_IMPACT"].includes(out.verdict))
    out.verdict = "NO_IMPACT";
  out.touched = (Array.isArray(out.touched) ? out.touched : []).filter(
    (t) => typeof t === "string"
  );
  out.watch_for = (Array.isArray(out.watch_for) ? out.watch_for : []).filter(
    (w) => typeof w === "string"
  );
  out.positions = (Array.isArray(out.positions) ? out.positions : []).filter(
    (p) =>
      p &&
      typeof p === "object" &&
      typeof p.id === "string" &&
      typeof p.note === "string"
  );
  if (!URGENCY[out.urgency]) out.urgency = "WAIT_AND_THINK";
  out.reasoning = asString(out.reasoning, "—");
  out.trap = asString(out.trap);
  out.urgency_why = asString(out.urgency_why);
  out.action = asString(out.action);
  out.severity = Math.max(0, Math.min(100, Number(out.severity) || 0));
  out.confidence = Math.max(0, Math.min(1, Number(out.confidence) || 0));
  return out;
}

export async function runLivePipeline(item, assumptions, apiKey, onStage) {
  const bankSize = assumptions.length;

  onStage({
    n: "01",
    label: "INGEST",
    detail: `${item.source} · ${item.reliability} · cadence ${item.cadence}`,
  });

  onStage({
    n: "02",
    label: "SCAN",
    detail: `${SCAN_MODEL} reading the bank of ${bankSize}…`,
    pending: true,
  });
  const scanRes = await callModel(
    SCAN_MODEL,
    scanPrompt(item, assumptions),
    apiKey,
    1500
  );
  const matches = (Array.isArray(scanRes.matches) ? scanRes.matches : [])
    .filter((m) => m && typeof m.id === "string" && !isNaN(Number(m.score)))
    .map((m) => ({
      id: m.id,
      score: Math.max(0, Math.min(1, Number(m.score))),
    }));
  const materiality = Math.max(0, Math.min(1, Number(scanRes.materiality) || 0));
  onStage({
    n: "02",
    label: "SCAN",
    detail: `bank of ${bankSize} · matched ${
      matches
        .map((m) => `${m.id} ${Number(m.score).toFixed(2)}`)
        .join(" · ") || "none"
    }`,
    replace: true,
  });

  const escalated = materiality >= MATERIALITY_THRESHOLD;
  onStage({
    n: "03",
    label: "WEIGH",
    detail: `materiality ${materiality.toFixed(2)} · threshold ${MATERIALITY_THRESHOLD.toFixed(
      2
    )} → ${escalated ? "ESCALATE" : "FAST PATH"}`,
  });

  let verdict;
  if (escalated) {
    onStage({
      n: "04",
      label: "DEEP",
      detail: `${DEEP_MODEL} interrogating story + assumptions…`,
      pending: true,
    });
    const scanSummary = { matches, materiality, note: asString(scanRes.note) };
    verdict = await callModel(
      DEEP_MODEL,
      deepPrompt(item, assumptions, scanSummary),
      apiKey,
      2000
    );
    onStage({
      n: "04",
      label: "DEEP",
      detail: `${DEEP_MODEL} · story + assumptions interrogated`,
      replace: true,
    });
  } else {
    verdict = scanRes.provisional || {};
    onStage({
      n: "04",
      label: "DEEP",
      detail: "skipped — below materiality threshold",
      dim: true,
    });
  }

  verdict = normalizeVerdict(verdict);
  onStage({
    n: "05",
    label: "VERDICT",
    detail: verdict.verdict.replace(/_/g, " "),
    final: true,
  });

  return {
    scan: { matches, materiality, note: asString(scanRes.note) },
    escalated,
    verdict,
  };
}
