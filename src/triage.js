import { MODEL_VIEW } from "./data.js";

// ---------------------------------------------------------------
// Two engines behind the same interface.
//
// DEMO mode  — deterministic, pre-authored triage results for the six
//              wire items. No network, no key. Written by hand and
//              labeled CACHED in the UI so they are never mistaken
//              for live model output.
// LIVE mode  — a real Messages API call from the browser using a key
//              the user supplies. The key is kept in localStorage and
//              sent only to api.anthropic.com.
// ---------------------------------------------------------------

export const LIVE_MODEL = "claude-opus-4-8";

const DEMO_ENGINE_DELAY_MS = 800;

// Pre-authored verdicts. Severity follows the exposure rule: it scales
// with the exposure of positions whose `depends` include a touched
// assumption.
export const CACHED_TRIAGE = {
  N1: {
    verdict: "ASSUMPTION_BREAK",
    touched: ["A1"],
    confidence: 0.95,
    severity: 85,
    reasoning:
      "The measurement regime itself changed: a new base year (2011-12 → 2022-23) and a switch to double deflation mean the revised 7.1% is printed on a different ruler than the 6.5% it replaces. History and any backtest keyed to the old series lose comparability for A1. This is a change OF the model, not a surprise within it.",
    trap: "Reading 6.5% → 7.1% as a growth acceleration and positioning for a hawkish repricing, when the number moved because the methodology changed, not the economy.",
    action:
      "Freeze growth-sensitive inputs until the back-series is published, then re-estimate trend growth on the new series before re-risking P1.",
    positions: [
      {
        id: "P1",
        note: "high-exposure duration long keyed to trend-growth inputs that depend on A1",
      },
    ],
  },
  N2: {
    verdict: "VALUE_UPDATE",
    touched: ["A1"],
    confidence: 0.9,
    severity: 35,
    reasoning:
      "An ordinary quarterly print inside the existing measurement regime. A 0.2pp miss versus consensus updates the growth estimate; it says nothing about how growth is measured. A1 holds.",
    trap: "Treating a routine 0.2pp miss as a regime signal — same topic as the base-year release, opposite category.",
    action:
      "Update the growth nowcast and let the model reprice; no registry change, no structural action.",
    positions: [
      { id: "P1", note: "marginal — one soft print nudges the easing path" },
    ],
  },
  N3: {
    verdict: "ASSUMPTION_BREAK",
    touched: ["A2"],
    confidence: 0.9,
    severity: 90,
    reasoning:
      "The inflation series the RBI's 4% target is measured against is being re-based with new basket weights. Printed CPI can shift level with no change in underlying prices, which breaks comparability for A2 and muddies how A3's reaction function reads the data.",
    trap: "Assuming the first print on the new basket is comparable to the old series — a lower food weight could mechanically print 'disinflation' that the RBI will not treat as real.",
    action:
      "Map the old-vs-new basket wedge before the first re-based print lands; stress P2 for a mechanical CPI level shift.",
    positions: [
      {
        id: "P2",
        note: "high-exposure OIS receiver priced directly off the CPI series being re-based",
      },
    ],
  },
  N4: {
    verdict: "VALUE_UPDATE",
    touched: ["A3"],
    confidence: 0.85,
    severity: 40,
    reasoning:
      "A rate decision made inside the stated framework — the statement explicitly retains the 4% target and data-dependence. This is the reaction function operating as specified, so it updates the policy-path estimate rather than the function itself.",
    trap: "Reading a cut as a change in the reaction function rather than the function doing exactly what A3 says it does.",
    action:
      "Mark the easing path forward on the curve; A3 intact, registry unchanged.",
    positions: [
      { id: "P2", note: "received OIS benefits directly from the cut" },
      { id: "P1", note: "duration long carried by the confirmed easing bias" },
    ],
  },
  N5: {
    verdict: "NO_IMPACT",
    touched: [],
    confidence: 0.9,
    severity: 5,
    reasoning:
      "Unverified social content with no methodological detail. It asserts something about A1's integrity but supplies no evidence that could be acted on. Source reliability fails the bar for touching the registry.",
    trap: "Letting an unverifiable viral claim leak into positioning — the cost of acting on noise exceeds the cost of monitoring it.",
    action:
      "Log and monitor; escalate only if corroborated by an official release or credible independent estimate.",
    positions: [],
  },
  N6: {
    verdict: "NO_IMPACT",
    touched: ["A5"],
    confidence: 0.7,
    severity: 25,
    reasoning:
      "A consultation is not a rule change — A5 still holds today, so nothing in the registry flips. But the flow assumption now carries a known expiry risk: if the cap is adopted, this becomes an assumption break with high exposure through P1.",
    trap: "Filing this under 'no impact' and forgetting it — the assumption holds, but it now has a date on which it might stop holding.",
    action:
      "Set a tripwire on the consultation outcome; pre-compute P1's flow sensitivity to a country-weight cap.",
    positions: [
      { id: "P1", note: "index-inclusion flows underpin the duration long" },
    ],
  },
};

function buildPrompt(item, assumptions) {
  const payload = {
    model_view: MODEL_VIEW.name,
    positions: MODEL_VIEW.positions,
    assumption_registry: assumptions.map((a) => ({
      id: a.id,
      text: a.text,
      status: a.status,
    })),
    news: {
      headline: item.headline,
      source: item.source,
      cadence: item.cadence,
      reliability: item.reliability,
    },
  };

  return `You are the triage engine inside "Assumption Watch", an assumption-surveillance tool for a fixed-income macro PM.

INPUT (JSON):
${JSON.stringify(payload, null, 2)}

TASK: Decide how this news item relates to the assumption registry, then weight it by the book.

Definitions:
- VALUE_UPDATE: a number moved WITHIN the existing measurement regime. Assumptions hold; update estimates.
- ASSUMPTION_BREAK: the measurement method, data-generating process, or rules THEMSELVES changed. History and backtests lose comparability for the touched assumptions.
- NO_IMPACT: touches no registry assumption, or source is too unreliable to act on (say so).

Severity rule: scale 0-100 by the exposure of positions whose "depends" include a touched assumption. A break with no linked exposure is low severity.

Respond with ONLY a JSON object, no markdown fences, no preamble:
{
  "verdict": "VALUE_UPDATE" | "ASSUMPTION_BREAK" | "NO_IMPACT",
  "touched": ["A1"],
  "confidence": 0.0-1.0,
  "severity": 0-100,
  "reasoning": "max 3 sentences",
  "trap": "one sentence: the plausible-but-wrong naive reading of this news",
  "action": "one imperative sentence for the PM",
  "positions": [{"id": "P1", "note": "why affected, one clause"}]
}`;
}

export function runCachedTriage(item) {
  return new Promise((resolve, reject) => {
    const result = CACHED_TRIAGE[item.id];
    setTimeout(() => {
      if (result) resolve(result);
      else
        reject(
          new Error(
            "No cached verdict for this item — switch to LIVE mode to triage it."
          )
        );
    }, DEMO_ENGINE_DELAY_MS);
  });
}

export async function runLiveTriage(item, assumptions, apiKey) {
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
      model: LIVE_MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: buildPrompt(item, assumptions) }],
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
    if (response.status === 401) {
      throw new Error(`API key rejected (401): ${detail}`);
    }
    if (response.status === 429) {
      throw new Error(`Rate limited (429) — wait a moment and retry.`);
    }
    throw new Error(`Triage call failed: ${detail}`);
  }

  const data = await response.json();
  const text = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}
