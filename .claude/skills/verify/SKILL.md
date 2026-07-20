---
name: verify
description: Build, launch, and drive Assumption Watch (Vite + React) to verify changes end-to-end in the browser.
---

# Verifying Assumption Watch

## Build / launch

- `npm install` then `npm run build` — build must pass first (fast, ~300ms).
- Dev server: use the Browser pane via `.claude/launch.json` (config name
  `assumption-watch`, port 5173). Don't run `npm run dev` in raw Bash.

## Flows worth driving

1. **Demo triage loop (the core demo moment):** click the first wire item
   (N1, MoSPI base-year release) → after ~0.8s a verdict card appears tagged
   `CACHED DEMO VERDICT` with an `ASSUMPTION BREAK` stamp, and registry item
   A1 flips `HOLDING → BREACHED` (red dot). `RESET` restores all 5 to
   HOLDING and clears cards.
2. **Live-mode gating:** `LIVE · API` toggle shows the key panel; manual
   entry textarea is disabled in demo mode, enabled in live mode. Clicking a
   wire item in live mode with no key shows a guard error and makes no
   network call.
3. **Live error path (no real key needed):** save a dummy key like
   `sk-ant-invalid-demo-key-000`, click a wire item → expect the in-app
   error `API key rejected (401): invalid x-api-key`. This also proves the
   CORS preflight to api.anthropic.com passes. Clear the key afterwards
   (CLEAR KEY) — it lives in localStorage under `assumption-watch-api-key`.

## Gotchas

- Wire-item buttons have no accessible names — in `read_page` they appear as
  unnamed buttons in DOM order after RESET: refs map to N1…N6 top-to-bottom.
- Disabled controls (RUN TRIAGE, demo-mode textarea) drop out of the
  interactive element list; use `javascript_tool` to assert their state.
- Full LIVE happy path (real verdict from the model) needs a real user API
  key — never enter one yourself; leave that path to the user and verify the
  401 path instead.
