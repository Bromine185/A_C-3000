# Assumption Watch

**Synthetic demo.** For a given news item *N*, decide whether it moves a number
*within* the model (value update) or changes the model itself (assumption
break) — and weight the verdict by the book's exposure.

Pipeline: **Registry → Map → Classify → Weigh by book → Act.**

Originally built as a Claude.ai artifact
([`reference/assumption-watch.original.jsx`](reference/assumption-watch.original.jsx));
this repo is the deployable Vite + React port.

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
| **DEMO · CACHED** (default) | Clicking a wire item replays a pre-authored, deterministic verdict. No network, no key — safe for a screen-share. | Nothing |
| **LIVE · API** | Each triage is a real Messages API call (`claude-opus-4-8`) straight from the browser. Enables the manual-entry box for arbitrary headlines. | Your Anthropic API key |

The live-mode key is stored in the browser's localStorage and sent only to
`api.anthropic.com` (via the documented
`anthropic-dangerous-direct-browser-access` CORS opt-in). Use a low-limit key
you can revoke, and clear it after the demo. For anything beyond a personal
demo, put the call behind a small backend instead of shipping a key to the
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
on a static host — the API call goes browser → Anthropic directly — but the
browser-key caveat above applies.

## Integrity notes

- Every wire item is a synthetic recreation and labeled as such; the two items
  tagged `REAL BASIS · FEB 2026` reconstruct actual MoSPI announcements
  (base-year revisions). Keep these labels if you modify the data — a fake
  headline that looks real in front of a finance professional is
  disqualifying.
- Cached verdicts are tagged `CACHED DEMO VERDICT` on every card so they are
  never mistaken for live model output; live verdicts are tagged with the
  model that produced them.
- Not investment advice. The tool triages; the PM decides.
