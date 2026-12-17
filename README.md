# DataAtlas

**Understand the World. Discover the Unexpected.**
Explore the world through data, patterns, comparisons and imagination.

DataAtlas is an interactive discovery site: compare countries, run clearly-labelled thought experiments, make enormous numbers understandable, and browse world records with the definitions spelled out.

**Zero paid dependencies.** No API keys, no backend, no database, no accounts, no analytics. Everything runs in the browser from data bundled in the repo. Preferences and favorites live in `localStorage`.

## Status (Phase 1 + Phase 2)

| Module | Status |
| --- | --- |
| Homepage (hero, daily discovery, explore worlds, "Wait… did you know?", popular explorations) | Working |
| Universal search (countries, rankings, discoveries, tools; `A vs B` and `what is one trillion` intents) | Working |
| World Compare (2–5 countries, 6 measures, bars, radar, differences, shareable URL) | Working |
| What If Engine (5 scenarios, sliders, formulas and assumptions shown) | Working |
| Big Numbers Lab (own number input, 100×100 dot grid, comparisons) | Working |
| World Records (10+ rankings, sortable, searchable, definitions, compare) | Working |
| Discovery pages (14 curated, individually linkable, JSON-LD) | Working |
| Favorites, recents, share/copy link, light/dark theme, reduced motion | Working |
| World Pulse, Time Machine, Human Story, Earth & Space, Data Stories | **Not built.** Each has a page that says so and lists what it needs |

### Honest limitations

- **Datasets are `provisional`.** Values were transcribed and rounded from the named public sources but have **not** yet been checked row-by-row, so no dataset has a `lastVerified` date. The UI shows a "Provisional" badge everywhere. See `/data-sources`. Verify before quoting numbers.
- **Only 36 countries are bundled**, not all ~195. Rankings say "among the countries in DataAtlas".
- **The globe is decorative.** It draws a graticule, a procedural dot field and country markers. Country outlines need Natural Earth boundaries (planned for World Pulse).
- **No server-side rendering.** `postbuild` writes per-route HTML with correct titles, descriptions and canonical URLs, but page content is rendered in the browser.
- Framer Motion is not used; animation is CSS (`prefers-reduced-motion` respected).

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # engine, data and render smoke tests
npm run build        # typecheck + production build + sitemap/per-route HTML
npm run preview
```

Requires Node 18+.

## Deploy for free (GitHub Pages)

1. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main`. `.github/workflows/deploy.yml` tests, builds and publishes.
3. The workflow sets `BASE_PATH=/DataAtlas/` and `SITE_URL=https://going-up-max.github.io/DataAtlas`. Change both if you rename the repo or use a custom domain (then use `BASE_PATH=/`).
4. Run `npm install` once locally and commit `package-lock.json`, then switch the workflow's `npm install` to `npm ci`.

Cloudflare Pages / Netlify (free tiers) also work: build command `npm run build`, output `dist`, env `SITE_URL=<your url>`, `BASE_PATH=/`.

## Architecture

```
src/
  data/        JSON datasets + modules.ts. Never edited by UI code. Every dataset carries provenance.
  engines/     Pure TypeScript, no React, unit-tested: comparison, simulation, visualization (number engine), search, statistics
  components/  layout, charts (shared AnimatedBarChart, ComparisonChart, RadarChart, NumberVisualizer, SimulationSlider), cards, globe (lazy, Three.js), search, common
  pages/       one folder per module
  router/      ~100-line History-API router (clean URLs, base-path aware) + routes.meta.json (single source for titles/sitemap)
  hooks/       localStorage, theme, favorites/recents, page meta, reduced motion
scripts/postbuild.mjs   sitemap, robots, per-route HTML, 404 fallback
tests/                  node:test via tsx
```

Three.js is loaded with a dynamic `import()` and has its own chunk, so it is only downloaded on pages that show the globe (currently the homepage).

## Data policy

Each dataset records: name, description, source name and URL, licence, data year, unit, last-verified date, methodology, missing-value handling and status (`provisional` | `verified`). `tests/data.test.ts` enforces this, refuses `verified` without a date, and re-computes every derived claim in the curated discoveries (for example Monaco ÷ Mongolia density, India + China share, Pluto vs Russia).

To verify a dataset: check each value against its `sourceUrl`, fix differences, then set `"status": "verified"` and `"lastVerified": "YYYY-MM-DD"` in the JSON.

Missing values are `null`, shown as "No data", excluded from rankings, never set to zero.

## Roadmap

1. **Verify datasets** and extend to all UN member states.
2. **World Pulse**: Natural Earth boundaries (public domain) as local TopoJSON; globe plus a flat-map fallback.
3. **Time Machine / Human Story**: historical series (licence checked, e.g. Our World in Data CC BY).
4. **Earth & Space**: planet data is already in `src/data/astronomy`.
5. **Data Stories**: scroll-driven stories reusing the existing chart components.
6. Polish: prerendering, Lighthouse pass, browser-tested mobile layouts.

## Licence

Not chosen yet. Add a `LICENSE` file (MIT is a common choice). Underlying data remains under its sources' licences.
