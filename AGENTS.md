# AI Agent Operating Guide

This project is a reference scraper and snapshot archive for rebuilding
`particleformen.com`. Treat the committed `output/` directory as product data, not
as disposable build output.

## Mission

Help future agents reproduce, refresh, or inspect WordPress/WooCommerce snapshots
for use in a separate implementation project. The saved output is used to compare
layout, typography, colors, menus, product pages, cart behavior, and checkout
states against a new frontend.

## Repository Layout

- `scraper.js`
  - Main Playwright crawler.
  - Starts from `https://www.particleformen.com/?store_switch=en`.
  - Discovers internal English pages.
  - Captures screenshots and HTML.
  - Downloads CSS/images/fonts/allowed same-domain JS.
  - Rewrites captured asset URLs to local relative paths.
  - Strips third-party and tracking scripts before saving HTML.

- `output/html/`
  - Saved HTML pages.
  - File names are slugified URLs, for example
    `product-particle-face-cream.html`.
  - Interactive manual states should use descriptive names, for example
    `product-particle-face-cream-cart-drawer-open.html`.

- `output/screenshots/`
  - Screenshots matching HTML snapshots where available.

- `output/assets/`
  - Downloaded asset tree grouped by source host.
  - CSS files may contain rewritten `url(...)` paths.

- `output/pages.txt`
  - List of discovered/scraped live URLs.

## Setup

Run:

```bash
npm install
```

If Chromium is missing:

```bash
npx playwright install chromium
```

Then:

```bash
npm run scrape
```

## Scraper Behavior To Preserve

When modifying `scraper.js`, preserve these invariants:

- English-only capture:
  - Start with `?store_switch=en`.
  - Avoid non-English locale paths such as `/he/`, `/es/`, `/fr/`, etc.

- External script cleanup:
  - Third-party scripts must be blocked during capture.
  - Third-party script tags must not be saved in `output/html`.
  - Inline tracking snippets should be removed.
  - Known tracking and personalization systems include Google Tag Manager,
    Facebook, Hotjar, Klaviyo, Yotpo, Stamped, OptinMonster, VWO, TikTok,
    Pinterest, Bing, Criteo, Taboola, Outbrain, Richpanel, and similar pixels.

- Asset capture:
  - CSS, images, fonts, SVGs, videos, and other design assets should be saved.
  - Same-domain JS can be saved if it is not tracking/plugin code blocked by the
    scraper.
  - URLs in saved HTML/CSS should be rewritten to local relative paths when the
    asset exists locally.

- Output is intentional:
  - Do not add `output/` to `.gitignore`.
  - Do not delete existing snapshots unless explicitly asked.

## Manual Interactive Snapshots

Some states, such as a cart drawer open after adding a product, are easier to
capture with a one-off Playwright script. If doing this:

1. Use `?store_switch=en`.
2. Add the product or open the UI state.
3. Save a viewport screenshot and, when useful, a full-page screenshot.
4. Save `page.content()`.
5. Apply the same cleanup policy as `scraper.js`:
   - Remove remote third-party `<script>` tags.
   - Remove injected tracking inline scripts.
   - Remove hidden tracking pixels/iframes.
   - Rewrite allowed same-domain scripts/assets to local paths when possible.
6. Place files under the normal output folders:
   - HTML in `output/html/`
   - screenshots in `output/screenshots/`
   - state metadata in `output/html/` next to the HTML snapshot

For the face cream cart drawer snapshot, the canonical files are:

- `output/html/product-particle-face-cream-cart-drawer-open.html`
- `output/html/product-particle-face-cream-cart-drawer-open-state.json`
- `output/screenshots/product-particle-face-cream-cart-drawer-open.png`
- `output/screenshots/product-particle-face-cream-cart-drawer-open-fullpage.png`

## Quality Checks Before Committing

Before committing scraper or output changes:

```bash
git status --short
```

Check that:

- `node_modules/` is not staged.
- New output files are in `output/`, not temporary folders.
- Manual HTML snapshots do not contain remote script sources:

```bash
rg "<script\\b[^>]*\\bsrc=['\\\"](?:https?:)?//" output/html
```

It is acceptable for HTML to contain normal external links, product links, or
remote references in textual data. The critical rule is to avoid active external
tracking/script execution in saved snapshots.

## Working With The Snapshots

When comparing against a new frontend:

- Prefer the saved reference files over live pages for stable comparisons.
- Use the HTML to inspect DOM structure and linked CSS.
- Use screenshots for rendered layout and visual alignment.
- Do not treat unimplemented sections in a rebuild as defects when creating a fix
  list. Focus only on sections the rebuild has already attempted.
- For video hero sections, compare CSS/layout/text/overlay behavior rather than a
  single frame.

## Git Hygiene

- Commit `scraper.js`, docs, package files, and `output/`.
- Do not commit `node_modules/`, temporary Playwright comparison folders, or local
  debugging captures outside `output/`.
- Keep commit messages focused on why the snapshot or scraper changed.
