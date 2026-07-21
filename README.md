# Assumption Watch

**Synthetic demo.** For a given news item *N*, decide whether it moves a number
*within* the model (value update) or changes the model itself (assumption
break) — and weight the verdict by the book's exposure.

## The pipeline

```
00 Bank      systematically collect underlying assumptions used in all active models. 
01 INGEST    headline + source metadata
02 SCAN      cheap pass over the whole assumption bank — what does N touch, how hard?
03 WEIGH     materiality vs threshold (0.60) — is this worth real thought?
04 DEEP      only if material: a heavyweight model interrogates the story AND the assumptions
05 VERDICT   the dossier
```

The dossier is the product: headline, **verdict** (assumption break / value
update / no impact), **target assumptions**, severity weighted by book
exposure, the **trap** (the plausible-but-wrong naive read), **watch-for**
(future news that would confirm, escalate, or kill the read), and **urgency of
action** — `ACT NOW` (trade/hedge before the market reprices), `WAIT — THINK`
(no forced trade; the edge is in the re-estimate), or `NO ACTION`.

The two-stage design is the point: a fast model screens everything, the
expensive engine only runs where materiality clears the bar — surveillance
you can afford to run on the whole wire.

Originally built as a Claude.ai artifact
([`reference/assumption-watch.original.jsx`](reference/assumption-watch.original.jsx));
this repo is the deployable Vite + React app.

## Run it

```sh
npm install
npm run dev        # local dev server
npm run build      # production build → dist/
npm run preview    # serve the production build locally
```

## Two engines

| Mode | What happens | Needs |
|---|---|---|
| **DEMO** (default) | Pre-authored deterministic runs for the six wire items — the full pipeline trace replays, no network, no key. Safe for a screen-share. | Nothing |
| **LIVE** | Real Messages API calls from the browser: `claude-haiku-4-5` scans every item; items above the materiality threshold escalate to `claude-opus-4-8`. Enables manual entry for arbitrary headlines. | Your Anthropic API key |

The live-mode key is stored in the browser's localStorage and sent only to
`api.anthropic.com` (via the documented
`anthropic-dangerous-direct-browser-access` CORS opt-in). Use a low-limit key
you can revoke, and clear it after the demo. For anything beyond a personal
demo, put the calls behind a small backend instead of shipping a key to the
browser.

## Deploy

The build output is a static site — any static host works.

- **Vercel**: `npx vercel` from the repo root (framework auto-detected), or
  import the repo in the Vercel dashboard.
- **Netlify**: `npx netlify-cli deploy --build`, or drag `dist/` into the
  Netlify drop UI. Build command `npm run build`, publish directory `dist`.
- **GitHub Pages**: set `base: "/<repo-name>/"` in `vite.config.js`, build,
  and publish `dist/` (e.g. with the `gh-pages` package or a Pages workflow).

DEMO mode works on any of these with zero configuration. LIVE mode also works
on a static host — the API calls go browser → Anthropic directly — but the
browser-key caveat above applies.

## Integrity notes

- Every wire item is a synthetic recreation and labeled as such; the two items
  tagged `REAL BASIS FEB 2026` reconstruct actual MoSPI announcements
  (base-year revisions). Keep these labels if you modify the data — a fake
  headline that looks real in front of a finance professional is
  disqualifying.
- Demo dossiers are tagged `CACHED DEMO` so they are never mistaken for live
  model output; live dossiers name the models that produced them.
- Not investment advice. The tool triages; the PM decides.
