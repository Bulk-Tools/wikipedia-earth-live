# Wikipedia Earth — Live Knowledge Observatory

A calm, responsive, local-first dashboard for observing real public Wikipedia change events across language editions.

## Status and release safety

This repository is under active development. **Do not publish a public deployment yet.** Saud will explicitly authorize public launch when the project is complete. Do not enable GitHub Pages or create a public Vercel deployment.

## Run locally (recommended)

    pkg update -y
    pkg install git python -y
    git clone --branch feat/observatory-v1 https://github.com/Bulk-Tools/wikipedia-earth-live.git
    cd wikipedia-earth-live
    python -m http.server 8080

Open http://127.0.0.1:8080 in your browser. On a desktop, use the same Python command from the project root. No build tools, API keys, or Python packages are required.

## Private preview only (optional)

If a remote preview is needed before public launch, use Vercel Deployment Protection with authentication/password protection enabled for **all** preview deployments. Verify the protection in a private/incognito browser before sharing the URL. Never use a public preview URL, public Pages deployment, or an unprotected preview. Local/Termux is preferred until access protection is confirmed.

## Features

- Real Wikimedia EventStreams recent-change events; no simulated events.
- Article, editor, event type, edit summary, timestamps, bot/minor indicators and revision/diff links where provided.
- Language selection, per-language colour and generated audio identities, opt-in sound and local settings.
- Pause/resume, search, rankings and browser-local observed history.
- Lightweight canvas globe and responsive mobile layout.

## Data accuracy

Counts and rankings represent events received by this browser, not Wikipedia-wide totals. History begins when collection begins locally. EventStreams is a live feed; this application does not request replay. Historical global rankings require a continuously running collector and persistent database. Language filtering is performed in the browser over one global stream. The globe represents language-edition activity, never editor locations.

## Project structure

- index.html — static application (no build step).
- README.md — project documentation.
- .nojekyll — inert Pages compatibility marker; no Pages deployment is configured.

## Testing

JavaScript syntax is checked during development. A syntax check is not a substitute for a real browser/device smoke test. Before release, test live connection, selected-language metrics, all-editions mode, pause/resume, keyboard focus, sound controls, rankings, history and mobile performance on a physical Android device.

## Data source and attribution

Live events: https://stream.wikimedia.org/v2/stream/recentchange. This independent project is not affiliated with or endorsed by the Wikimedia Foundation.

## Public launch

Public deployment instructions will be added only after Saud explicitly approves public release.