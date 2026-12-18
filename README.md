# Wikipedia Earth — Live Knowledge Observatory

A calm, responsive, local-first dashboard for observing real public Wikipedia change events across language editions.

## Status and release safety

This repository is under active development. **Do not publish a public deployment yet.** Saud will explicitly authorize public launch when the project is complete. Do not enable GitHub Pages or create a public Vercel deployment. The automatic GitHub Pages workflow has been removed.

## Run locally (recommended)

    pkg update -y
    pkg install git python -y
    git clone --branch feat/observatory-v1 https://github.com/Bulk-Tools/wikipedia-earth-live.git
    cd wikipedia-earth-live
    python -m http.server 8080

Open http://127.0.0.1:8080 in your browser. On desktop, run the same Python command from the project root. No build tools, API keys, Node.js, or Python packages are required.

## Private preview only (optional)

If a remote preview is genuinely needed before public launch, use Vercel Deployment Protection with authentication/password protection enabled for every preview deployment. Verify the protection in a private/incognito browser before sharing the URL. Never use a public preview URL, public Pages deployment, or an unprotected preview. Local/Termux is preferred until access protection is confirmed. No Vercel deployment has been made by this project workflow.

## Features

- Real Wikimedia EventStreams recent-change events; no simulated data. EventSource is closed and re-created with exponential backoff after connection errors; idle-but-open streams are not mistaken for outages.
- Article, editor, wiki, event type, namespace, summary, timestamp, bot/minor/patrolled flags, old/new byte lengths, revision IDs and diff links where the event supplies them.
- Selected-language metrics and charts; Wikipedia language editions are separated from other Wikimedia projects, with an optional project inclusion control for rankings.
- English, multiple editions, all discovered editions, search, progressive discovery and custom wiki-prefix validation against Wikimedia's site matrix.
- Language-specific colours, orbit/pulse identity and locally generated tones; opt-in sound, per-language mute, explicit preview, master volume and ambient mode.
- Pause/resume with newest-first queue draining, batched feed rendering, search, type filters and accessible edit detail actions.
- Session / 10-minute / 1-hour leaderboards, language movement, gaps above/below, overtaking animation, article/editor rankings and per-language article ranking filter.
- Per-language observed-history chart, optional language comparison, labelled axes, language-share bars and edit-size distribution bars.
- Original lightweight dot-matrix Earth, atmosphere glow, stars, simplified day/night shading and event-tied language-coloured ripples. The globe is an abstract language activity display, never editor geolocation.
- Focus mode with floating exit and Escape key, dark/light themes, reduced-motion support, local settings and JSON history export.

## Data accuracy and scope

Live counts, rankings and counters are scoped to the selected Wikipedia language editions by default. The ranking view can optionally include other Wikimedia projects such as Commons and Wikidata. The global EventStreams connection remains one stream; selection filters events in the browser.

Counts and rankings represent events received by this browser, not Wikipedia-wide totals. The session ranking calculation retains a bounded 50,000-event in-memory window. Local history begins when collection starts in this browser and is stored in browser storage; it cannot reconstruct events from before collection began. EventStreams is used from the live edge; this application does not request replay. Historical global rankings require a continuously running collector and persistent database.

Some event types do not provide every metadata field. Missing namespace, revision, size or patrol data is shown as unavailable rather than invented. For anonymous contributors, the user link goes to the wiki's recent changes page. Project URLs use the event's server_url when supplied, with explicit Commons/Wikidata fallbacks.

## Project structure

- index.html — static application (no build step).
- README.md — project documentation.
- .nojekyll — inert Pages compatibility marker only; no public Pages workflow is configured.

## Testing and QA

Development checks performed in this round:

- Parsed the complete embedded JavaScript with the JavaScript engine (syntax validation passed).
- Checked all literal JavaScript DOM ID references against HTML IDs: no missing IDs and no duplicate IDs.
- Static checks confirmed selected-scope counters, project separation, composite event keys, pause queue order, focus escape, filtered-picker preservation/recovery, ranking windows, per-language history controls, original globe data, preview label, restored sound preference and removal of feed aria-live announcements.
- Confirmed the public GitHub Pages workflow file is deleted and README deployment guidance is local-first/private-preview-only.

Not yet performed: an interactive Chrome run, a physical Samsung Galaxy A16 test, actual audio playback, a live disconnect/reconnect session, or visual/performance measurements. No public preview was created to perform those tests. These remain explicit round-3 QA tasks.

## Data source and attribution

Live events: https://stream.wikimedia.org/v2/stream/recentchange. This independent project is not affiliated with or endorsed by the Wikimedia Foundation.

## Public launch

Public deployment instructions will be added only after Saud explicitly approves public release.