# Wikipedia Earth — Live Knowledge Observatory

A calm, responsive, local-first observatory for watching real public Wikipedia changes across language editions — with an interactive rotating Earth, gentle sound identities and live rankings.

## Status and release safety

This repository is under active development. **Do not publish a public deployment yet.** Saud will explicitly authorize public launch when the project is complete. Do not enable GitHub Pages or create a public Vercel deployment. The automatic GitHub Pages workflow has been removed. Muse reports that a protected Vercel preview is now deployed; this repository change does not create or alter that deployment.

## Run locally (recommended)

    pkg update -y
    pkg install git python -y
    git clone --branch feat/observatory-v1 https://github.com/Bulk-Tools/wikipedia-earth-live.git
    cd wikipedia-earth-live
    python -m http.server 8080

Open http://127.0.0.1:8080 in your browser. On desktop, run the same Python command from the project root. No build tools, API keys, Node.js, or Python packages are required.

## Private preview only (optional)

Saud selected the Vercel project name **`wikipedia-multiverse`**. Muse reports the project is connected to `Bulk-Tools/wikipedia-earth-live`, with Vercel Authentication (Require Log In) enabled for **all deployments** on the Hobby plan. Password protection is a Pro add-on and is not enabled. Muse's current private preview is `https://wikipedia-multiverse-6axyx717y-neonic-tools.vercel.app/` (reported tested on commit `79f7f39`; later branch commits should trigger a new preview). Production domain `https://wikipedia-multiverse.vercel.app/` currently serves the `main` branch README-only 404 and is also protected. This report comes from Muse; verify authentication again in a signed-out browser after each deployment. Never publish or promote a public deployment.

## Features

- Real Wikimedia EventStreams recent-change events; no simulated data. EventSource is closed and re-created with exponential backoff after connection errors; idle-but-open streams are not mistaken for outages.
- Article, editor, wiki, event type, namespace, summary, timestamp, bot/minor/patrolled flags, old/new byte lengths, revision IDs and diff links where the event supplies them.
- Selected-language metrics and charts; Wikipedia language editions are separated from other Wikimedia projects, with an optional project inclusion control for rankings.
- English, multiple editions, all discovered editions, search, progressive discovery and custom wiki-prefix validation against Wikimedia's site matrix.
- Language-specific colours, orbit/pulse identity and locally generated tones; opt-in sound, per-language mute, explicit preview, master volume and ambient mode.
- Pause/resume with newest-first queue draining, batched feed rendering, search and type filters. The feed defaults to hiding bot and log/categorize noise, groups consecutive same-editor/type bursts, and deduplicates repeated identical category events; each noise filter can be changed.
- Fair session / 10-minute / 1-hour leaderboards across all observed Wikipedia editions, independent of feed selection, with an explicit reset baseline, movement arrows, gaps above/below, article/editor rankings and edition filter.
- Per-language observed-history chart, optional language comparison, labelled axes, language-share bars and edit-size distribution bars.
- Original interactive dot-matrix Earth with cached continent points, brighter land dots, atmospheric rim glow, twinkling stars and a moving day/night terminator. Event ripples are capped at four concurrent top-edition signals, throttled, smaller, dimmer and faster-fading. Drag to rotate with inertia; pinch or wheel to zoom. It visualises edition activity, never editor geolocation.
- Motion polish: eased view/card transitions, newest-row feed entrance, animated metric tweening, animated detail panel, gentle language preview pulse and milestone toast.
- Responsive one-thumb bottom navigation on small screens, sticky desktop navigation, hash deep links with browser Back/Forward, and back-to-top control.
- Animation intensity has Off / Gentle / Full ranges; reduced-motion preference is respected. The globe animation pauses when the tab is hidden or the globe is off-screen; canvas pixel ratio is capped for mobile.
- True ambient focus mode showing the Earth and key counters while hiding the feed, rankings preview and normal navigation; floating exit and Escape key. Includes dark/light themes, reduced-motion support, local settings, optional canvas RAF estimate in Settings and JSON history export.

## Data accuracy and scope

Live metrics, history charts and feed are scoped to selected Wikipedia editions by default. The leaderboard independently counts all Wikipedia editions observed since page load or the last ranking reset, so selecting All editions later does not give English a head start. Rankings can optionally include other Wikimedia projects such as Commons and Wikidata. The global EventStreams connection remains one stream; selection filters the feed and metrics in the browser.

Counts and rankings represent events received by this browser, not Wikipedia-wide totals. The ranking calculation retains a bounded 50,000-event in-memory window. Reset ranking counts to establish a new equal baseline. Language labels use `Intl.DisplayNames` where possible, with the wiki code shown separately. Local history begins when collection starts in this browser and is stored in browser storage; it cannot reconstruct events from before collection began. EventStreams is used from the live edge; this application does not request replay. Historical global rankings require a continuously running collector and persistent database.

Some event types do not provide every metadata field. Missing namespace, revision, size or patrol data is shown as unavailable rather than invented. For anonymous contributors, the user link goes to the wiki's recent changes page. Project URLs use the event's server_url when supplied, with explicit Commons/Wikidata fallbacks.

## Project structure

- index.html — static application (no build step).
- vercel.json — security headers, restrictive Content Security Policy, clean URLs and no-index headers for preview safety.
- README.md — project documentation.
- .nojekyll — inert Pages compatibility marker only; no public Pages workflow is configured.

## Testing and QA

Muse's Round 4 live QA (reported by Muse) passed page loading, live Wikimedia stream, Earth rendering, mobile bottom navigation, hash routing, English-only selected feed/counters, All-editions selection, ranking population (224 events / 34 editions in under one minute), focus exit and counter tweening on a mobile-size browser viewport. The Round 4 fixes in this branch have not yet been re-tested by Muse.

Round 4 code-level checks performed in this environment:

- Parsed the complete embedded JavaScript after the motion, navigation and globe changes (syntax validation passed).
- Confirmed all literal JavaScript DOM ID references resolve and no HTML IDs are duplicated.
- Checked presence of drag/pinch/wheel input, cached land-dot rendering, DPR cap, hidden-tab and off-screen animation pause, intensity modes, animated metric updates, hash routing and mobile bottom navigation.
- Parsed `vercel.json` as JSON and reviewed its CSP origins against the Wikimedia EventStreams and site-matrix requests.
- Checked all literal JavaScript DOM ID references against HTML IDs: no missing IDs and no duplicate IDs.
- Static checks confirmed selected-scope counters, project separation, composite event keys, pause queue order, focus escape, filtered-picker preservation/recovery, ranking windows, per-language history controls, original globe data, preview label, restored sound preference and removal of feed aria-live announcements.
- Confirmed the public GitHub Pages workflow file is deleted and README deployment guidance is local-first/private-preview-only.

Not yet performed by this code-editing environment: interactive Chrome rendering of the Round 4 fixes, physical Samsung Galaxy A16 run, actual audio playback, controlled network interruption/reconnect, or measured FPS/long-task/battery profiling. The Settings FPS indicator estimates the globe's own RAF callback rate; it is not a full-device FPS benchmark. Static code checks do not prove 60 FPS. Muse should re-test the latest protected preview.

## Data source and attribution

Live events: https://stream.wikimedia.org/v2/stream/recentchange. This independent project is not affiliated with or endorsed by the Wikimedia Foundation.

## Vercel preview configuration — private only

`vercel.json` adds a restrictive Content Security Policy, anti-framing, MIME sniffing protection, a limited Permissions Policy, clean URLs and `X-Robots-Tag: noindex`. It also sets `git.deploymentEnabled.main` to `false`: automatic Git deployments from `main` are disabled while feature-branch Preview deployments (including `feat/observatory-v1`) remain enabled. This protects the README-only production branch until Saud approves release. Remove or change this rule only as part of an explicitly approved launch. **These headers do not make a deployment private.** Muse reports Vercel Authentication (Require Log In) is enabled for all deployments on the Hobby plan; authentication is the privacy control. Verify it in a signed-out browser. Keep project name `wikipedia-multiverse`; do not make a public deployment. Do not merge PR #1 until Saud approves.

## Public launch

Public deployment instructions will be added only after Saud explicitly approves public release.