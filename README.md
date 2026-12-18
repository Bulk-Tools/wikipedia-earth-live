# Wikipedia Earth — Live Knowledge Observatory

A calm, responsive, local-first dashboard for observing real public Wikipedia change events across language editions.

## Version 1

This is a static browser application. It connects directly to Wikimedia EventStreams and needs no API key, application server, account, or paid hosting.

### Included

- Live public recent-change events from Wikimedia EventStreams, with native EventSource reconnection.
- Article, contributor, revision/diff, edit summary, timestamp, wiki, bot/minor flags and byte delta where supplied by the event.
- English default, multiple language editions, all editions, language search and custom wiki codes.
- Stable per-language colours, animated activity globe and locally synthesized language tones.
- Opt-in audio, master volume, ambient tones, preview controls and sound throttling.
- Pause/resume display queue, search, event-type filter, bot/minor filters and an edit detail panel.
- Session rankings for language editions, articles and editors.
- Local observed-history charts, language counts and byte-change distribution.
- Focus mode, light/dark theme, reduced visual motion, animation intensity and JSON history export.
- No editor geolocation. The globe is an abstract activity visualization, not a map of people.

### Data accuracy and historical rankings

Wikimedia EventStreams is primarily a live stream; its documentation describes a bounded replay window (roughly 7–31 days depending on stream configuration) when a consumer explicitly requests a start time. This v1 starts at the live edge and does not request replay. Rankings count events this browser has received during its current session. The history view stores aggregate minute/daily counts locally, starting when the app is first used. It cannot reconstruct prior events or claim global totals for periods before collection began.

Reliable shared 7/30-day or all-time rankings require a continuously running collector and persistent database. That is intentionally not part of this no-server static v1.

The stream is global. Language filtering happens in the browser, so selecting one language does not reduce network traffic. All-editions mode remains one stream with a bounded feed and aggregate rankings.

## Run locally

From the repository root, run a static HTTP server:

    python -m http.server 8080

Open http://127.0.0.1:8080.

### Termux on Android

    pkg update -y
    pkg install git python -y
    git clone https://github.com/Bulk-Tools/wikipedia-earth-live.git
    cd wikipedia-earth-live
    git switch feat/observatory-v1
    python -m http.server 8080

The branch switch is needed until pull request #1 is merged. After merge, a fresh clone of main needs no branch switch. Open http://127.0.0.1:8080 in Chrome. Keep Termux running while using the page. For better battery life, reduce animation intensity or pause the feed.

## Deploy free

### Recommended: GitHub Pages

1. Push/merge the project into the repository's main branch.
2. Open repository Settings → Pages.
3. Under Build and deployment, select Deploy from a branch.
4. Select GitHub Actions as the source if the Pages workflow is present, or choose main and /(root) for branch deployment.
5. Wait for the deployment. The expected URL is https://bulk-tools.github.io/wikipedia-earth-live/ if Pages is enabled.

Cloudflare Pages and Netlify can also host this as a static site. Use the repository root as the publish directory and no build command.

## Project structure

- index.html — complete static application (HTML, CSS and JavaScript; no build step).
- README.md — project documentation.
- .nojekyll — GitHub Pages marker.
- .github/workflows/pages.yml — optional GitHub Actions deployment workflow.

## Accessibility and performance

The interface supports keyboard-operable navigation and edit details, labelled controls, responsive mobile layout, visible focus treatment and reduced-motion preferences. The globe and charts use lightweight 2D canvas rather than a heavy 3D engine. Audio is opt-in and generated locally after user interaction.

## Known limitations

- The browser must be able to reach Wikimedia EventStreams. Network filters or outages can interrupt the connection; EventSource reconnects automatically.
- Counts are local observations, not authoritative Wikipedia-wide totals.
- History is local to one browser and is not shared across devices.
- The picker starts with common editions; a custom wiki prefix ending in "wiki" can be added in Settings.
- Some event types omit metadata. Missing summaries or revision IDs are handled gracefully.
- The globe does not show editor locations.
- Browser audio depends on Web Audio support and user interaction.

## Data source and attribution

Live events: https://stream.wikimedia.org/v2/stream/recentchange . Article and contributor links lead to Wikimedia projects. Wikipedia and Wikimedia are trademarks of the Wikimedia Foundation. This independent project is not affiliated with or endorsed by the Foundation.

## Roadmap

- Optional server-side collector for shared historical aggregates.
- Better per-language historical comparisons and hourly heatmaps backed by collected data.
- Language metadata discovery from Wikimedia's site matrix.
- Automated browser QA and performance budgets.
