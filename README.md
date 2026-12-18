# Wikipedia Earth — Live Knowledge Observatory

A calm, responsive, local-first observatory for watching real public Wikipedia changes across language editions — with an interactive rotating Earth, gentle sound identities and live rankings.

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

Saud selected the Vercel project name **`wikipedia-multiverse`**. If a remote preview is needed, connect this repository and use `feat/observatory-v1` as a Preview branch. Enable Vercel Deployment Protection / Vercel Authentication (or password protection where available) for **all** deployments before sharing any preview URL. Verify in a signed-out/private browser that the site requires authentication. Keep `main` as the Production Branch only if production deployments are disabled/blocked in Vercel project settings; do not promote or alias a deployment to production. Never use an unprotected preview. Local/Termux remains preferred. **No Vercel deployment has been made by this code change.**

## Features

- Real Wikimedia EventStreams recent-change events; no simulated data. EventSource is closed and re-created with exponential backoff after connection errors; idle-but-open streams are not mistaken for outages.
- Article, editor, wiki, event type, namespace, summary, timestamp, bot/minor/patrolled flags, old/new byte lengths, revision IDs and diff links where the event supplies them.
- Selected-language metrics and charts; Wikipedia language editions are separated from other Wikimedia projects, with an optional project inclusion control for rankings.
- English, multiple editions, all discovered editions, search, progressive discovery and custom wiki-prefix validation against Wikimedia's site matrix.
- Language-specific colours, orbit/pulse identity and locally generated tones; opt-in sound, per-language mute, explicit preview, master volume and ambient mode.
- Pause/resume with newest-first queue draining, batched feed rendering, search, type filters and accessible edit detail actions.
- Session / 10-minute / 1-hour leaderboards, language movement, gaps above/below, overtaking animation, article/editor rankings and per-language article ranking filter.
- Per-language observed-history chart, optional language comparison, labelled axes, language-share bars and edit-size distribution bars.
- Original interactive dot-matrix Earth with cached continent points, atmospheric rim glow, twinkling stars, a moving day/night terminator and language-coloured event ripples. Drag to rotate with inertia; pinch or wheel to zoom. It visualises edition activity, never editor geolocation.
- Motion polish: eased view/card transitions, newest-row feed entrance, animated metric tweening, animated detail panel, gentle language preview pulse and milestone toast.
- Responsive one-thumb bottom navigation on small screens, sticky desktop navigation, hash deep links with browser Back/Forward, and back-to-top control.
- Animation intensity has Off / Gentle / Full ranges; reduced-motion preference is respected. The globe animation pauses when the tab is hidden or the globe is off-screen; canvas pixel ratio is capped for mobile.
- Focus mode with floating exit and Escape key, dark/light themes, reduced-motion support, local settings and JSON history export.

## Data accuracy and scope

Live counts, rankings and counters are scoped to the selected Wikipedia language editions by default. The ranking view can optionally include other Wikimedia projects such as Commons and Wikidata. The global EventStreams connection remains one stream; selection filters events in the browser.

Counts and rankings represent events received by this browser, not Wikipedia-wide totals. The session ranking calculation retains a bounded 50,000-event in-memory window. Local history begins when collection starts in this browser and is stored in browser storage; it cannot reconstruct events from before collection began. EventStreams is used from the live edge; this application does not request replay. Historical global rankings require a continuously running collector and persistent database.

Some event types do not provide every metadata field. Missing namespace, revision, size or patrol data is shown as unavailable rather than invented. For anonymous contributors, the user link goes to the wiki's recent changes page. Project URLs use the event's server_url when supplied, with explicit Commons/Wikidata fallbacks.

## Project structure

- index.html — static application (no build step).
- vercel.json — security headers, restrictive Content Security Policy, clean URLs and no-index headers for preview safety.
- README.md — project documentation.
- .nojekyll — inert Pages compatibility marker only; no public Pages workflow is configured.

## Testing and QA

Round 3 code-level checks performed in this environment:

- Parsed the complete embedded JavaScript after the motion, navigation and globe changes (syntax validation passed).
- Confirmed all literal JavaScript DOM ID references resolve and no HTML IDs are duplicated.
- Checked presence of drag/pinch/wheel input, cached land-dot rendering, DPR cap, hidden-tab and off-screen animation pause, intensity modes, animated metric updates, hash routing and mobile bottom navigation.
- Parsed `vercel.json` as JSON and reviewed its CSP origins against the Wikimedia EventStreams and site-matrix requests.
- Checked all literal JavaScript DOM ID references against HTML IDs: no missing IDs and no duplicate IDs.
- Static checks confirmed selected-scope counters, project separation, composite event keys, pause queue order, focus escape, filtered-picker preservation/recovery, ranking windows, per-language history controls, original globe data, preview label, restored sound preference and removal of feed aria-live announcements.
- Confirmed the public GitHub Pages workflow file is deleted and README deployment guidance is local-first/private-preview-only.

Not yet performed: interactive Chrome rendering, actual Wikimedia event playback in a browser, a physical Samsung Galaxy A16 run, audio playback, controlled network interruption/reconnect, or measured FPS/long-task/battery profiling. Static code checks do not prove 60 FPS. No public preview was created. Muse should run these checks on the protected preview only after Deployment Protection is verified, or locally first.

## Data source and attribution

Live events: https://stream.wikimedia.org/v2/stream/recentchange. This independent project is not affiliated with or endorsed by the Wikimedia Foundation.

## Vercel preview configuration — private only

`vercel.json` adds a restrictive Content Security Policy, anti-framing, MIME sniffing protection, a limited Permissions Policy, clean URLs and `X-Robots-Tag: noindex`. **These headers do not make a deployment private and do not disable deployments from `main`.** Privacy must be enforced in Vercel project settings: enable Deployment Protection / Vercel Authentication for every deployment, require authentication for preview URLs, and do not promote a deployment to Production. Keep the project name `wikipedia-multiverse`. Do not make a public deployment. Do not merge PR #1 until Saud approves.

## Public launch

Public deployment instructions will be added only after Saud explicitly approves public release.