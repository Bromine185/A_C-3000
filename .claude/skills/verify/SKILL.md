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

1. **Escalated demo run (the core demo moment):** click wire item N1 (MoSPI
   base-year release). The PIPELINE trace appears stage by stage —
   `01 INGEST → 02 SCAN (matched A1 0.94…) → 03 WEIGH (materiality 0.91 →
   ESCALATE) → 04 DEEP → 05 VERDICT ASSUMPTION BREAK` (~3.5s total) — then
   the dossier renders (verdict, urgency chip `WAIT — THINK`, target
   assumptions, watch-for, PM action) and A1 flips to BREACHED in the bank
   rail. `RESET` restores the bank and clears trace/dossier/history.
2. **Fast-path kill:** N5 (SOCIAL / UNVERIFIED) — trace shows
   `04 DEEP skipped — below materiality threshold`, dossier says
   `FAST PATH · SCAN ONLY`, verdict NO IMPACT, urgency NO ACTION.
3. **ACT NOW path:** N3 (CPI rebase) — escalates, verdict ASSUMPTION BREAK,
   filled red `ACT NOW` chip, A2 flips.
4. **Live-mode gating:** LIVE toggle shows the key row; manual entry input is
   disabled in demo, enabled in live. Wire click in live without a key shows
   a guard error, no network call.
5. **Live error path (no real key needed):** save a dummy key like
   `sk-ant-invalid-demo-key-000`, click a wire item → in-app error
   `API key rejected (401): invalid x-api-key` (also proves CORS preflight
   passes). Clear the key after — localStorage `assumption-watch-api-key`.
6. **Layout regression:** after 2+ runs the HISTORY list appears — check
   `document.scrollingElement.scrollWidth - clientWidth === 0` (the nowrap
   ellipsis headline previously forced horizontal overflow).
7. **History snapshot:** run N2 (VALUE UPDATE, A1 holds), then N1 (breaks
   A1), then reopen N2 from HISTORY — its TARGET ASSUMPTIONS must show A1
   HOLDING (run-time snapshot via `entry.bank`), not today's BREACHED bank.
8. **Mid-run RESET:** click N1, hit RESET ~1s in, wait 4s — no trace,
   dossier, history, or BREACHED flag may resurrect (epoch guard in
   App.jsx `run()`/`reset()`), and a new run must start immediately.

## Gotchas

- Wire-item buttons have no accessible names — in `read_page` they appear as
  unnamed buttons in DOM order: N1…N6 top-to-bottom.
- Disabled controls drop out of the interactive element list; assert their
  state with `javascript_tool`.
- Full LIVE happy path (real haiku scan → opus escalation) needs a real user
  API key — never enter one yourself; verify the 401 path instead.
