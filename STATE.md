# Release state

The Living Valley is a static WebGL 2 site. Its public source is [lukesbrave/living-valley](https://github.com/lukesbrave/living-valley). GitHub Pages publishes the committed `docs/` directory on `main` to [the public site](https://lukesbrave.github.io/living-valley/).

## [1.0.0](https://github.com/lukesbrave/living-valley/releases/tag/v1.0.0) · 2026-12-23

GitHub Pages published [38d1c46](https://github.com/lukesbrave/living-valley/commit/38d1c46ed70ae903bd8cbb1fa40745cbb85a1963) from `main`. All 12 public files matched their SHA-256 hashes in the release commit. A fresh clone reproduced the site from the included model exports.

Desktop Chromium and touch-enabled WebKit at 390 × 844 passed the live navigation and shared link checks. Local tests covered all 30 village routes, 73 pedestrian paths, six delivery routes, the market, the windmills and the river. The [standalone HTML](https://github.com/lukesbrave/living-valley/releases/download/v1.0.0/Living-Valley.html) also opened and navigated offline in Chromium.

Standalone HTML SHA-256 `22efa7ef39d78e129bf42b35051b4145510a31115cb71a4f2ed85817f50510d5`.

The first public version includes six villages, the cottage builds, working deliveries, daily routines, free walking and the river flight to Duck Dock. The folded map opens the controls and tours.

For source changes, rebuild with `npm run build`, run the tests in the [README](README.md), and include the updated assets. The site has no service or database to migrate.
