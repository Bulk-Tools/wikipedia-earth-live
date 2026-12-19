# Wikipedia Earth — Live Knowledge Observatory

A calm, responsive, local-first observatory for watching real public Wikipedia changes across language editions — with an interactive rotating Earth, gentle sound identities and live rankings.

## Status and release safety

Public launch authorized by Saud on 18 December 2026. Production deploys from the `main` branch to https://wikipedia-multiverse.vercel.app/ .

## Run locally (recommended)

    pkg update -y
    pkg install git python -y
    git clone --branch feat/observatory-v1 https://github.com/Bulk-Tools/wikipedia-earth-live.git
    cd wikipedia-earth-live
    python -m http.server 8080

Open http://127.0.0.1:8080 in your browser. On desktop, run the same Python command from the project root. No build tools, API keys, Node.js, or Python packages are required.

## Public site

Live at https://wikipedia-multiverse.vercel.app/ (Vercel project `wikipedia-multiverse`, production branch `main`).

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
- True ambient focus mode showing the Earth and key counters while hiding the feed, rankings preview and normal navigation; floating exit and Escape key. Includes dark/light themes, reduced-motion support, local settings, optional isolated canvas RAF estimate in Settings, JSON and CSV history export.
- Runtime isolation: globe drawing, FPS sampling, event processing, feed rendering and metrics are guarded independently. Metrics scheduling and the EventStreams connection are started immediately after safe preference hydration, before optional UI binding or view initialization. A canvas failure reveals a static SVG Earth fallback and displays its exact error message and first stack line. Errors are logged to the console and surfaced in a visible retry banner; metrics use their own guarded timer. The globe paints immediately before starting its animation loop and has an IntersectionObserver fallback.
- Feed empty states explain active filters and provide a one-tap Show all action; search matches article, editor, summary and readable language name and has a Clear control. Pausing explicitly says counters continue counting.
- Article/editor rankings count only namespace-0 edit/new events; history chart counts edit/new events rather than logs/categorize events. All-edition language rankings remain event counts. Sound notes are throttled to no more than two per second.

## Data accuracy and scope

Live metrics, history charts and feed are scoped to selected Wikipedia editions by default. The leaderboard independently counts all Wikipedia editions observed since page load or the last ranking reset, so selecting All editions later does not give English a head start. Rankings can optionally include other Wikimedia projects such as Commons and Wikidata. The global EventStreams connection remains one stream; selection filters the feed and metrics in the browser.

Counts and rankings represent events received by this browser, not Wikipedia-wide totals. The ranking calculation retains a bounded 50,000-event in-memory window. Reset ranking counts to establish a new equal baseline. Language labels use `Intl.DisplayNames` where possible, with the wiki code shown separately. Local history begins when collection starts in this browser and is stored in browser storage; it cannot reconstruct events from before collection began. EventStreams is used from the live edge; this application does not request replay. Historical global rankings require a continuously running collector and persistent database.

Some event types do not provide every metadata field. Missing namespace, revision, size or patrol data is shown as unavailable rather than invented. For anonymous contributors, the user link goes to the wiki's recent changes page. Project URLs use the event's server_url when supplied, with explicit Commons/Wikidata fallbacks.

## Project structure

- index.html — static application (no build step).
- vercel.json — security headers, restrictive Content Security Policy and clean URLs.
- README.md — project documentation.
- .nojekyll — inert Pages compatibility marker only; no public Pages workflow is configured.

## Round 7 diagnosis and changes

Muse's Round 7 test identified the exact exception: `reducedMotion is not defined` in `animateGlobe`. The helper was referenced by globe drawing, metric tweening, and navigation but was absent from the application. This shared missing function explains the reported Application error and why the error boundary was not sufficient to keep every downstream update healthy. A single helper now combines the app's Minimal Motion setting with the browser's `prefers-reduced-motion` media preference.

The first-visit preference default is now All Wikipedia editions. Existing stored choices are preserved, so a returning visitor who chose English-only stays English-only.

Navigation now provides focused Live, Globe, Rankings, History and Languages tabs, with Articles, Editors, Sound, Settings and About grouped under More. The existing globe card is moved between Live and its dedicated Globe workspace rather than duplicating its canvas. Sound settings are similarly moved between Settings and Sound, preserving one set of controls and IDs. Article and editor ranking workspaces now receive their own rendered data; article rows are based on namespace-0 edit/new events. Inspect detail returns focus to its invoking control and closes with Escape; the detail sheet is responsive.

A GitHub Actions workflow now runs the Node smoke tests and ESLint `no-undef` against the inline browser application. The lint step is designed to catch undefined browser-script identifiers before a preview is produced. CI must pass before this round can be considered accepted.

## Testing and QA

Muse's Round 5 report identified a release-blocking blank globe and frozen metrics on the `5978a06` preview, despite feed events arriving. The browser session available to this coding environment was redirected to `https://vercel.com/login` by Vercel Authentication; therefore it could not inspect the app, capture application console errors, or verify the reported runtime failure. No browser pass is claimed. Muse must retest the next protected preview while authenticated and confirm the exact deployed commit.

The Round 5 code response is committed on `feat/observatory-v1` after the reported `5978a06` build. It removes the Round 4 cached-leader dependency from the event-to-globe ripple path, paints the globe immediately, adds independent error boundaries and a visible retry state, isolates the FPS callback, and keeps metrics on a separate guarded timer. This is a defensive repair; the exact triggering exception has not been observed because the preview was inaccessible to the browser session.

Muse's Round 4 live QA (reported by Muse) passed page loading, live Wikimedia stream, Earth rendering, mobile bottom navigation, hash routing, English-only selected feed/counters, All-editions selection, ranking population (224 events / 34 editions in under one minute), focus exit and counter tweening on a mobile-size browser viewport. Round 4 fixes were not yet re-tested by Muse before the Round 5 regression report.

Round 4 code-level checks performed in this environment:

- Parsed the complete embedded JavaScript after the motion, navigation and globe changes (syntax validation passed).
- Confirmed all literal JavaScript DOM ID references resolve and no HTML IDs are duplicated.
- Checked presence of drag/pinch/wheel input, cached land-dot rendering, DPR cap, hidden-tab and off-screen animation pause, intensity modes, animated metric updates, hash routing and mobile bottom navigation.
- Parsed `vercel.json` as JSON and reviewed its CSP origins against the Wikimedia EventStreams and site-matrix requests.
- Checked all literal JavaScript DOM ID references against HTML IDs: no missing IDs and no duplicate IDs.
- Static checks confirmed selected-scope counters, project separation, composite event keys, pause queue order, focus escape, filtered-picker preservation/recovery, ranking windows, per-language history controls, original globe data, preview label, restored sound preference and removal of feed aria-live announcements.
- Confirmed the public GitHub Pages workflow file is deleted and README deployment guidance is local-first/private-preview-only.

Not yet performed by this code-editing environment: interactive Chrome rendering of the Round 4 fixes, physical Samsung Galaxy A16 run, actual audio playback, controlled network interruption/reconnect, or measured FPS/long-task/battery profiling. The Settings FPS indicator estimates the globe's own RAF callback rate; it is not a full-device FPS benchmark. Static code checks do not prove 60 FPS. Muse should re-test the latest protected preview.

Round 5 code-level checks performed after the repair:

- Complete embedded JavaScript compiles with `new Function` (syntax pass).
- No duplicate HTML IDs.
- Confirmed independent safe wrappers for metrics, globe drawing, FPS sampling, feed/event processing and startup; uncaught errors and rejected promises log to console and show a retry banner.
- Confirmed immediate globe paint and an IntersectionObserver fallback; globe leaders are recalculated from selected counts in the event path rather than being dependent on the metrics timer's cached leader list.
- Confirmed clear-search, language-name search, filter-aware Show all empty state, pause explanation, 44px mobile navigation controls, light-theme contrast overrides, edit/new-only history, namespace-0 edit/new article/editor rankings, stale-stream reconnect and CSV export.

Still not performed: authenticated interactive browser testing of the app, actual sound output, controlled stream interruption, real mobile device testing or Samsung Galaxy A16 profiling. Round 7 fixes have not yet been verified in the authenticated stable preview. The private preview login blocked the available browser session. Static validation is not acceptance QA.

## Data source and attribution

Live events: https://stream.wikimedia.org/v2/stream/recentchange. This independent project is not affiliated with or endorsed by the Wikimedia Foundation.

## Vercel preview configuration — private only

`vercel.json` adds a restrictive Content Security Policy, anti-framing, MIME sniffing protection, a limited Permissions Policy, clean URLs and `X-Robots-Tag: noindex`. It also sets `git.deploymentEnabled.main` to `false`: automatic Git deployments from `main` are disabled while feature-branch Preview deployments (including `feat/observatory-v1`) remain enabled. This protects the README-only production branch until Saud approves release. Remove or change this rule only as part of an explicitly approved launch. **These headers do not make a deployment private.** Muse reports Vercel Authentication (Require Log In) is enabled for all deployments on the Hobby plan; authentication is the privacy control. Verify it in a signed-out browser. Keep project name `wikipedia-multiverse`; do not make a public deployment. Do not merge PR #1 until Saud approves.

## Public launch

Public deployment instructions will be added only after Saud explicitly approves public release.
## Round 8 — Muse rewrite (18 Dec 2026)
Saud ordered Muse to edit code itself; ChatGPT only for specific technical questions, not code.
Clean rewrite: many clean tabs (Live/Globe/Rankings/Articles/History/Languages/Editors/Sound/Settings/About),
O(1) counters, throttled feed rendering (calm, capped rows), guaranteed globe paint with capped DPR and
off-screen pause, working Articles + Inspect panel, real per-article history via MediaWiki + Pageviews APIs
with Daily/Monthly/Yearly/3y/5y/All-time filters, English/All quick language chips, per-language colour/pulse/tone,
live ranking bars with overtake markers. CSP widened for *.wikipedia.org + wikimedia.org APIs.
QA: Chromium screenshots (mobile+desktop), CDP injection of 60 events verified counters=60, active=5,
feed capped 35, rankings/articles populated, inspect opens, 6 history range chips, English-only total correct,
globe canvas non-blank. Live stream/API verified via curl (headless Chromium cannot use the sandbox proxy auth).
Vercel preview stays private (wikipedia-multiverse); not public until Saud says.

## Round 8 follow-up — revision history and performance (18 Dec 2026)

- Article history now paginates the MediaWiki revision API (500 revisions per request), caches each article/range in memory for 15 minutes, and stops at 5,000 revisions per range to bound mobile network and memory use. If the cap is reached, the UI labels the result as a sample and explicitly states that older revisions are excluded. All time is therefore a bounded sample for very active pages, not a guaranteed lifetime total.
- Article analytics include edits per period, cumulative revisions, distinct editors per period, page-size growth, oldest/newest fetched revisions, peak period, top editors, and optional pageviews from Wikimedia's Pageviews API. Pageviews may be unavailable for some ranges/pages; revision data remains separate.
- Feed article titles open Inspect + Article History. Articles search and article ranking rows use the same history workflow. The Wikipedia page and full revision-history links remain available inside the panel.
- Performance work: event batches are processed on animation frames; the feed is capped; feed rendering is dirty-flagged and search is debounced; counters use per-edition rolling 60-second aggregates rather than rescanning the event list; globe/chart DPR is capped; the globe pauses when the document or globe is off-screen; Live no longer duplicates the language-leader panel, and the activity pulse is grouped with the Globe workspace. Settings exposes a canvas FPS estimate and Long Tasks API count where supported.
- The globe uses one canvas Earth. The SVG fallback is hidden during normal canvas rendering and is shown only if canvas setup/drawing fails. Inspect overlay z-index is above the sticky navigation.
- Validation: GitHub Actions npm run qa is required for this branch. Source-level checks are not a substitute for authenticated live preview QA or a physical Galaxy A16 performance measurement. Do not claim 60 FPS until measured on the target device.
- Release guardrail unchanged: keep PR #1 open/unmerged, Vercel Authentication enabled for all deployments, and no public deployment until Saud explicitly approves.

## Round 8.1 — history scope and rendering refinements

- Language History now offers the same Daily / Monthly / Yearly / 3-year / 5-year / All-time windows. It is explicitly local-observation data only; it cannot reconstruct language-wide history from before this browser began collecting.
- Live feed has a collapsible event-type filter and defaults to grouping rapid consecutive edits to the same article by the same editor. Grouping can be disabled in Settings. Bot and log hiding remain enabled by default.
- The dirty-render scheduler now uses a throttled timer rather than an idle animation-frame loop; ranking tables are refreshed only while a Rankings, Articles, Editors, or Globe workspace is active.
- Mobile DPR caps: globe 1.2 and charts 1.25. These are performance safeguards, not a promise of 60 FPS.

- Globe activity ripples are aggregated by language edition instead of spawning one ripple per event; the milestone heart-catcher animation is retained and respects reduced-motion preferences.

## Hatnote-inspired stream techniques (18 Dec 2026)
Original implementation only — no Hatnote code or assets copied. Slim retained
events (no raw payload), deterministic per-article globe position from a hash of
edition+title, square-root capped edit size, long-fade (7.2s) pooled rings
(96) and pooled editor labels (12, 6.5s fade), additions ring bells and
removals pluck with pitch deepening by edit size, maximum 15 simultaneous
edit voices, exponentially weighted edits/min (recent edits count most),
log feed/visual cap of 3/sec (counters still count every log), early
canary/non-edition/type filtering before queueing, and pooled canvas
stars/gradients/land dots.

## Phase 2+3 (19 Dec 2026)
- Play = Pulsekeeper lite: tap live-edit blooms, sparks/level/combo, Daily 5,
  streak, relic cards, share card. Ads-ready slot in Play only, no ads yet.
- Sleep = Nocturne: live edits become soft felt piano (density-capped),
  procedural rain/ocean/fire/crickets mixer, sleep timer with slow fade,
  black OLED veil, wake lock, media session. No ads in Sleep, ever.
- 100 endless mixes: licence-verified CC0/public-domain Commons stems from
  the existing music library combined with procedural layers, looping
  forever (10-20h). No unverified stream URLs.


## Phase 4+5 (19 Dec 2026)

- Phase 4 informative/advanced: zero-typing topic chips + Surprise me, Why-it-matters 3-icon strip, Live Twin (English vs Urdu/German), knowledge-graph link chips, deep-time year slider, voice narration (speechSynthesis), provenance badge on every card. `assets/advanced.js` + `assets/advanced.css`.
- Phase 5 coding check: smoke tests extended to advanced.js, duplicate-id check, voice sound-leak guard into Sleep mode, escaped untrusted API text, CSP already restricts connect/img/media to Wikimedia. Known limit: lint needs `npm install` (eslint) — CI installs it; local lint without install fails with module-not-found, not a code error.

## Gemini audit quick wins (19 Dec 2026)

- Cache-bust: every CSS/JS asset carries `?v=20261219-1`; Vercel serves
  `/assets/*` immutable for a year, shell/`sw.js`/manifest `no-cache`.
  Bump the version in `index.html` and `sw.js` together on each deploy.
- Lint covers all 12 JS files (`assets/*`, `scripts/*`, `tests/*`, `sw.js`,
  eslint config) via `scripts/lint-assets.js`; cross-file browser globals
  are declared in `eslint.config.js` so `no-undef` stays meaningful.
- Play/Sleep split: `assets/piano.js` (shared felt piano + helpers),
  `assets/play.js` (Pulsekeeper), `assets/sleep.js` (Nocturne),
  `assets/play-sleep.js` is now only the edit/mode coordinator.
- `assets/streams.json`: machine-readable catalogue of the 22
  licence-verified CC0/public-domain stems; `npm run validate:streams`
  enforces licence, Commons source, no duplicates, sync with `MUSIC`
  in `app.js`, and >=100 derivable endless mixes.
- Repo hygiene: `package-lock.json` (local/CI `npm ci`; workflow file update to run on
  `main` is pending — GitHub App lacks workflows permission, local commit has it),
  `LICENSE` (MIT code; content/music licences noted), `.gitignore`,
  `robots.txt`, `sitemap.xml`, Open Graph/Twitter cards (`assets/og.svg`).
- PWA: `manifest.webmanifest` + `sw.js` (versioned cache-first shell,
  network-first page, offline fallback; live streams/audio never cached)
  + SVG icon. Installable; sleep audio still needs a tap to start.
