const { chromium } = require('playwright');
const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');
const { URL } = require('url');

const START_URL    = 'https://www.particleformen.com/?store_switch=en';
const BASE_URL     = 'https://www.particleformen.com';
const OWN_DOMAIN   = 'particleformen.com';
const CART_URL     = BASE_URL + '/cart-page/';
const CHECKOUT_URL = BASE_URL + '/checkout/';

// Subdomains of particleformen.com that serve ONLY tracking/analytics code.
const TRACKING_SUBDOMAINS = new Set([
  'ss.particleformen.com',
  'gtm.particleformen.com',
  'tag.particleformen.com',
  'tracking.particleformen.com',
  'analytics.particleformen.com',
]);

// Own-domain WP plugin JS files that load external widgets/trackers — block entirely.
const OWN_JS_BLOCKLIST = [
  /stampedio|stamped-io|woo-stamped/i,
  /richpanel/i,
  /omnisend/i,
  /jurni/i,
  /obtp/i,
  /metorik/i,
  /klaviyo/i,
  /yotpo/i,
  /cookiebot|uc\.js/i,
];

// Non-English locale path prefixes to skip
const LOCALE_RE = /^\/(he|es|fr|de|ca|gb|au|it|br|ja|pt|nl|pl|sv|da|fi|no|ru|zh|ko)(\/|$)/;
// Pages we never auto-add to the scrape queue (login, account management, admin)
const SKIP_RE   = /(login|my-account|wp-admin|wp-login)/i;

const ASSET_CT_RE  = /text\/css|image\/|font\/|application\/font|image\/svg/i;
const ASSET_EXT_RE = /\.(css|png|jpe?g|gif|webp|svg|avif|woff2?|ttf|otf|eot|ico|mp4|webm)(\?|$)/i;
const JS_CT_RE     = /javascript/i;
const JS_EXT_RE    = /\.(js|mjs)(\?|$)/i;

const OUT_DIR     = path.join(__dirname, 'output');
const SCREENSHOTS = path.join(OUT_DIR, 'screenshots');
const HTML_DIR    = path.join(OUT_DIR, 'html');
const ASSETS_DIR  = path.join(OUT_DIR, 'assets');
const PAGES_TXT   = path.join(OUT_DIR, 'pages.txt');

for (const d of [OUT_DIR, SCREENSHOTS, HTML_DIR, ASSETS_DIR]) fs.mkdirSync(d, { recursive: true });

// ── Pure helpers ───────────────────────────────────────────────────────────────

function isOwn(urlStr) {
  try { return new URL(urlStr).hostname.endsWith(OWN_DOMAIN); } catch { return false; }
}

// Stricter than isOwn — excludes tracking subdomains even if they're on our domain.
function isOwnJs(urlStr) {
  try {
    const host = new URL(urlStr).hostname;
    return host.endsWith(OWN_DOMAIN) && !TRACKING_SUBDOMAINS.has(host);
  } catch { return false; }
}

// Returns true for own-domain plugin JS files we still want to block/strip.
function isBlockedOwnJs(urlStr) {
  try {
    const { pathname } = new URL(urlStr);
    return OWN_JS_BLOCKLIST.some(p => p.test(pathname));
  } catch { return false; }
}

function slugify(urlStr) {
  try {
    const p = new URL(urlStr).pathname.replace(/^\/|\/$/g, '') || 'home';
    return p.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'home';
  } catch { return 'page'; }
}

function normalise(href) {
  try {
    const u = new URL(href, BASE_URL);
    u.hash = ''; u.search = '';
    return u.toString().replace(/\/$/, '') || BASE_URL;
  } catch { return null; }
}

const CT_TO_EXT = {
  'text/css': '.css', 'application/javascript': '.js', 'text/javascript': '.js',
  'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif',
  'image/webp': '.webp', 'image/svg+xml': '.svg', 'image/avif': '.avif',
  'font/woff2': '.woff2', 'font/woff': '.woff', 'application/font-woff2': '.woff2',
  'application/font-woff': '.woff', 'font/ttf': '.ttf', 'font/otf': '.otf',
};

function getLocalPath(remoteUrl, contentType = '') {
  try {
    const u = new URL(remoteUrl);
    let filePath = u.pathname.replace(/^\//, '') || 'index';
    if (u.search) {
      const ext  = path.extname(filePath);
      const base = ext ? filePath.slice(0, -ext.length) : filePath;
      const qh   = Buffer.from(u.search).toString('base64').replace(/[^a-z0-9]/gi, '').slice(0, 8);
      filePath   = `${base}_${qh}${ext}`;
    }
    if (!path.extname(filePath)) {
      const ct  = contentType.split(';')[0].trim().toLowerCase();
      filePath += CT_TO_EXT[ct] || '';
    }
    filePath = filePath.split('/').map(s => s.replace(/[<>:"|?*\\]/g, '_')).join('/');
    return path.join(ASSETS_DIR, u.hostname, filePath);
  } catch { return null; }
}

function relPath(from, to) {
  return path.relative(path.dirname(from), to).replace(/\\/g, '/');
}

// Replace absolute remote URLs (captured in urlToLocal) with local relative paths.
function rewriteUrls(content, outputFile, urlToLocal) {
  const entries = [...urlToLocal.entries()].sort((a, b) => b[0].length - a[0].length);
  let out = content;
  for (const [remote, local] of entries) {
    const rel = relPath(outputFile, local);
    out = out.split(remote).join(rel);
    out = out.split(remote.replace(/^https?:/, '')).join(rel);
  }
  return out;
}

// Download a remote file to disk, following redirects.
function downloadFile(fileUrl, destPath, hops = 5) {
  return new Promise((resolve, reject) => {
    if (!hops) return reject(new Error('Too many redirects'));
    const proto = fileUrl.startsWith('https') ? https : http;
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    const file = fs.createWriteStream(destPath);
    proto.get(fileUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close(); fs.unlink(destPath, () => {});
        return downloadFile(new URL(res.headers.location, fileUrl).href, destPath, hops - 1)
               .then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        file.close(); fs.unlink(destPath, () => {});
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', err => { fs.unlink(destPath, () => {}); reject(err); });
  });
}

// ── HTML cleaning ──────────────────────────────────────────────────────────────

// Strip any <script src="https://..."> that is external OR a blocked own-domain plugin.
function stripExternalScriptTags(html) {
  const keep = src => isOwnJs(src) && !isBlockedOwnJs(src);
  html = html.replace(
    /<script\b[^>]*\bsrc=(["'])(https?:\/\/[^"']+)\1[^>]*>[\s\S]*?<\/script>/gi,
    (m, q, src) => keep(src) ? m : ''
  );
  html = html.replace(
    /<script\b[^>]*\bsrc=(["'])(https?:\/\/[^"']+)\1[^>]*\/?>/gi,
    (m, q, src) => keep(src) ? m : ''
  );
  // Strip inline config scripts for blocked plugins (e.g. id="woo-stamped-io-public-...-extra")
  html = html.replace(
    /<script\b(?![^>]*\bsrc=)[^>]*\bid=(["'])([^"']*(?:stamped|richpanel|omnisend|jurni|obtp|metorik|klaviyo|yotpo|cookiebot)[^"']*)\1[^>]*>[\s\S]*?<\/script>/gi,
    ''
  );
  return html;
}

const TRACKING_INLINE = [
  /googletagmanager|dataLayer\.push|GTM-/i,
  /fbq\s*\(|_fbq|fbevents|connect\.facebook/i,
  /_hjSettings|hjid|hotjar/i,
  /klaviyo|_learnq/i,
  /snaptr\s*\(|sc_project|snapchat/i,
  /ttq\.|tiktok|TiktokAnalytics/i,
  /pintrk\s*\(|pinterest/i,
  /stackadapt|saq\s*\(/i,
  /adalyser/i,
  /tv2track/i,
  /obtp\s*[.(]/i,
  /rkp\s*[.(]/i,
  /vwoCode|visualwebsiteoptimizer|_vis_opt|vwo_acc_id/i,
  /Cookiebot|CookieConsent|cookieconsent|uc\.js/i,
  /braintree/i,
  /metorik/i,
  /yotpo|stamped\.io/i,
  /segment\.com|segment\.io/i,
  /TriplePixel|triplewhale/i,
  /northbeam/i,
  /bat\.bing\.com|uet_id/i,
  /criteo|cto_bundle/i,
  /outbrain|obApi/i,
  /taboola/i,
  /reddit.*pixel|rdt\(/i,
  /richpanel/i,
  /teads|teads-fellow/i,
  /matomo|_paq\s*=/i,
  /tag4arm|tag\.wknd\.ai|wknd\.ai/i,
  /jurni/i,
  /stamped\.io|stampedio/i,
  /omnisend/i,
  /drip\s*\(/i,
  /intercom/i,
  /drift\s*\(/i,
  /zendesk/i,
  /liveChat|livechat/i,
  /freshchat|freshdesk/i,
  /omappapi|optinmonster/i,
  /jsstore|geq\.|GoodEnough/i,
  /amazonaws\.com\/jsstore/i,
  /window\.richpanel|richpanel\.load/i,
  /wknd\.ai|tag4arm/i,
];

function stripInlineTracking(html) {
  html = html.replace(
    /<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi,
    (match, body) => TRACKING_INLINE.some(p => p.test(body)) ? '' : match
  );
  html = html.replace(
    /<noscript\b[^>]*>[\s\S]*?(?:googletagmanager|facebook\.net|snapchat|tiktok|pinterest|hotjar|bat\.bing)[\s\S]*?<\/noscript>/gi,
    ''
  );
  return html;
}

// Absolutize relative src/href/srcset/data-src in the DOM before saving HTML.
async function absolutizeDOM(page) {
  await page.evaluate((base) => {
    const abs = r => { try { return new URL(r, base).href; } catch { return r; } };
    document.querySelectorAll('[src]').forEach(el => {
      const v = el.getAttribute('src');
      if (v && !v.startsWith('data:') && !v.startsWith('blob:') && !v.startsWith('http'))
        el.setAttribute('src', abs(v));
    });
    document.querySelectorAll('[href]').forEach(el => {
      const v = el.getAttribute('href');
      if (v && !v.startsWith('data:') && !v.startsWith('javascript:')
             && !v.startsWith('mailto:') && !v.startsWith('tel:')
             && !v.startsWith('http') && !v.startsWith('#'))
        el.setAttribute('href', abs(v));
    });
    document.querySelectorAll('[srcset]').forEach(el => {
      const raw = el.getAttribute('srcset') || '';
      el.setAttribute('srcset', raw.replace(/(^|,)\s*(\S+)(\s[^,]*)?/g, (m, sep, url, desc) =>
        `${sep} ${url.startsWith('http') ? url : abs(url)}${desc || ''}`
      ));
    });
    document.querySelectorAll('[data-src]').forEach(el => {
      const v = el.getAttribute('data-src');
      if (v && !v.startsWith('data:') && !v.startsWith('http'))
        el.setAttribute('data-src', abs(v));
    });
  }, BASE_URL);
}

// ── CSS post-processor ─────────────────────────────────────────────────────────
// Resolves every url() in every captured CSS file, downloads missing assets,
// then rewrites all url() references to local relative paths.
async function resolveCssAssets(urlToLocal, urlToCtType) {
  const cssEntries = [];
  for (const [remoteUrl, localPath] of urlToLocal) {
    const ct = urlToCtType.get(remoteUrl) || '';
    if (localPath.endsWith('.css') || /text\/css/i.test(ct))
      cssEntries.push({ remoteUrl, localPath });
  }

  const missing = new Map();
  const URL_RE  = /url\(\s*(["']?)([^"')\s]+)\1\s*\)/g;

  // Pass 1 — collect all url() references and identify which assets are missing
  for (const { remoteUrl, localPath } of cssEntries) {
    let css;
    try { css = fs.readFileSync(localPath, 'utf8'); } catch { continue; }
    let m;
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(css)) !== null) {
      const raw = m[2];
      if (raw.startsWith('data:') || raw.startsWith('#')) continue;
      let absUrl;
      try { absUrl = new URL(raw, remoteUrl).href; } catch { continue; }
      if (!urlToLocal.has(absUrl) && absUrl.startsWith('http') && !missing.has(absUrl)) {
        const dest = getLocalPath(absUrl);
        if (dest) missing.set(absUrl, dest);
      }
    }
  }

  // Pass 2 — download missing assets
  let downloaded = 0;
  for (const [absUrl, dest] of missing) {
    if (fs.existsSync(dest)) { urlToLocal.set(absUrl, dest); continue; }
    try {
      await downloadFile(absUrl, dest);
      urlToLocal.set(absUrl, dest);
      downloaded++;
      console.log(`    ↓ ${path.basename(dest)}`);
    } catch (e) {
      console.warn(`    ✗ could not fetch ${path.basename(dest)}: ${e.message}`);
    }
  }

  // Pass 3 — rewrite url() in every CSS file to local relative paths
  let rewritten = 0;
  for (const { remoteUrl, localPath } of cssEntries) {
    let css;
    try { css = fs.readFileSync(localPath, 'utf8'); } catch { continue; }
    const newCss = css.replace(URL_RE, (match, quote, raw) => {
      if (raw.startsWith('data:') || raw.startsWith('#')) return match;
      let absUrl;
      try { absUrl = new URL(raw, remoteUrl).href; } catch { return match; }
      if (urlToLocal.has(absUrl)) {
        const rel = relPath(localPath, urlToLocal.get(absUrl));
        return `url(${quote}${rel}${quote})`;
      }
      return match;
    });
    if (newCss !== css) { fs.writeFileSync(localPath, newCss, 'utf8'); rewritten++; }
  }

  return { downloaded, rewritten };
}

// ── Main ──────────────────────────────────────────────────────────────────────

(async () => {
  console.log('Launching Chromium…');
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
               '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1440, height: 900 },
  });

  const urlToLocal   = new Map();
  const urlToCtType  = new Map();
  const scrapedPages = [];

  // ── Page helpers (closures over shared state) ──────────────────────────────

  function setupPageHandlers(page) {
    // Block all external / tracking / blocked-plugin JS with an empty response.
    page.route('**/*', async (route) => {
      const req  = route.request();
      const url  = req.url();
      const type = req.resourceType();
      if (type === 'script' && (!isOwnJs(url) || isBlockedOwnJs(url)))
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
      return route.continue();
    });

    // Capture CSS / images / fonts from any domain; JS only from own non-tracking subdomains.
    page.on('response', async (res) => {
      try {
        if (res.status() < 200 || res.status() >= 400) return;
        const url = res.url();
        if (!url.startsWith('http') || urlToLocal.has(url)) return;

        const ct      = res.headers()['content-type'] || '';
        const ownJs   = isOwnJs(url) && !isBlockedOwnJs(url) && (JS_CT_RE.test(ct) || JS_EXT_RE.test(url));
        const isAsset = ASSET_CT_RE.test(ct) || ASSET_EXT_RE.test(url);
        if (!ownJs && !isAsset) return;

        const localPath = getLocalPath(url, ct);
        if (!localPath) return;

        const buf = await res.body();
        if (!buf || buf.length === 0) return;

        fs.mkdirSync(path.dirname(localPath), { recursive: true });
        fs.writeFileSync(localPath, buf);
        urlToLocal.set(url, localPath);
        urlToCtType.set(url, ct);
      } catch { /* body consumed or I/O error */ }
    });
  }

  async function scrapePage(pageUrl, slug, waitMs = 2000) {
    console.log(`\nScraping: ${pageUrl}  →  ${slug}`);
    const page = await context.newPage();
    setupPageHandlers(page);

    try {
      await page.goto(pageUrl, { waitUntil: 'load', timeout: 90000 });
      await page.waitForTimeout(waitMs);

      await page.screenshot({ path: path.join(SCREENSHOTS, `${slug}.png`), fullPage: true });

      await absolutizeDOM(page);
      const rawHtml  = await page.content();
      const htmlPath = path.join(HTML_DIR, `${slug}.html`);

      let html = stripExternalScriptTags(rawHtml);
      html = stripInlineTracking(html);
      html = rewriteUrls(html, htmlPath, urlToLocal);

      fs.writeFileSync(htmlPath, html, 'utf8');
      console.log(`  ✔ screenshot + html saved  (assets so far: ${urlToLocal.size})`);
      scrapedPages.push(pageUrl);
    } catch (err) {
      console.warn(`  ⚠ FAILED: ${err.message}`);
    }

    await page.close();
  }

  // ── Phase 1: Set English cookie & discover all pages ────────────────────────
  console.log('\n── Phase 1: Discovering pages ──');

  const setup = await context.newPage();
  await setup.goto(START_URL, { waitUntil: 'load', timeout: 90000 });
  await setup.waitForTimeout(1500);

  // Hover over the Products top-level menu item to reveal the full product sub-menu.
  console.log('  Hovering Products menu to expose dropdown…');
  try {
    await setup.hover('#menu-item-112235 > a', { timeout: 5000 });
    await setup.waitForTimeout(900);
    console.log('  ✔ hovered');
  } catch {
    try {
      await setup.hover('#menu-item-112235', { timeout: 3000 });
      await setup.waitForTimeout(900);
    } catch {
      console.warn('  ⚠ could not hover Products menu — dropdown items may be missing');
    }
  }

  // Collect all links now visible in the top nav (including the hovered dropdown).
  const navLinks = await setup.evaluate(() => {
    const sels = [
      '.menu-topmenu-container a',
      'nav a', 'header a',
      '[class*="nav"] a', '[class*="menu"] a',
    ];
    const seen = new Set(), out = [];
    for (const s of sels)
      document.querySelectorAll(s).forEach(el => {
        if (el.href && !seen.has(el.href)) { seen.add(el.href); out.push(el.href); }
      });
    return out;
  });

  // Also collect all footer links.
  const footerLinks = await setup.evaluate(() => {
    const sels = ['footer a[href]', '.footer a[href]', '#footer a[href]', '[class*="footer"] a[href]'];
    const seen = new Set(), out = [];
    for (const s of sels)
      document.querySelectorAll(s).forEach(el => {
        if (el.href && !seen.has(el.href)) { seen.add(el.href); out.push(el.href); }
      });
    return out;
  });

  await setup.close();

  // Build deduplicated page queue (English, no admin/account/cart/checkout).
  const pageQueue = [BASE_URL];
  const seenPages = new Set([BASE_URL]);

  for (const href of [...navLinks, ...footerLinks]) {
    const norm = normalise(href);
    if (!norm) continue;
    try {
      const { hostname, pathname } = new URL(norm);
      if (!hostname.endsWith(OWN_DOMAIN)) continue;
      if (seenPages.has(norm)) continue;
      if (SKIP_RE.test(pathname) || LOCALE_RE.test(pathname)) continue;
      // Cart and checkout are scraped separately in Phase 4 & 5.
      if (/\/(cart|cart-page|checkout)\/?$/.test(pathname)) continue;
      seenPages.add(norm);
      pageQueue.push(norm);
    } catch { continue; }
  }

  console.log(`\n  Discovered ${pageQueue.length} page(s):`);
  pageQueue.forEach((u, i) => console.log(`    ${String(i + 1).padStart(2)}. ${u}`));

  // ── Phase 2: Scrape all discovered pages ─────────────────────────────────────
  console.log(`\n── Phase 2: Scraping ${pageQueue.length} pages ──`);

  for (const [i, pageUrl] of pageQueue.entries()) {
    const slug = slugify(pageUrl);
    process.stdout.write(`\n[${i + 1}/${pageQueue.length}] `);
    await scrapePage(pageUrl, slug, 2000);
  }

  // ── Phase 3: Add all products to cart ────────────────────────────────────────
  const productPages = pageQueue.filter(u => {
    try { return /\/product\/[^/]+\/?$/.test(new URL(u).pathname); } catch { return false; }
  });
  console.log(`\n── Phase 3: Adding ${productPages.length} product(s) to cart ──`);

  for (const [i, productUrl] of productPages.entries()) {
    console.log(`\n[${i + 1}/${productPages.length}] ${productUrl}`);
    const page = await context.newPage();

    // Block tracking JS (no asset capture needed — pages already scraped in Phase 2).
    await page.route('**/*', async (route) => {
      const req  = route.request();
      const url  = req.url();
      const type = req.resourceType();
      if (type === 'script' && (!isOwnJs(url) || isBlockedOwnJs(url)))
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
      return route.continue();
    });

    try {
      await page.goto(productUrl, { waitUntil: 'load', timeout: 90000 });
      await page.waitForTimeout(1500);

      // Handle variable products: trigger WooCommerce variation matching by
      // selecting the first non-empty option in each variation dropdown.
      const variationSelects = await page.$$('form.variations_form select');
      if (variationSelects.length > 0) {
        console.log(`  Variable product — selecting first variation for ${variationSelects.length} attribute(s)…`);
        for (const sel of variationSelects) {
          await sel.evaluate(el => {
            const first = Array.from(el.options).find(o => o.value !== '');
            if (first) {
              el.value = first.value;
              el.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
          await page.waitForTimeout(400);
        }
        // Wait for WooCommerce AJAX to match the variation and enable the button.
        await page.waitForTimeout(2000);
      }

      // Click the Add to Cart button.
      const btn = await page.$('button.single_add_to_cart_button');
      if (btn) {
        const isDisabled = await btn.evaluate(
          el => el.disabled || el.classList.contains('disabled')
        );
        if (!isDisabled) {
          await btn.click();
          // Wait for AJAX cart update (or redirect-to-cart) to complete.
          await page.waitForTimeout(3000);
          console.log('  ✔ added to cart');
        } else {
          console.warn('  ⚠ button disabled — variation may require manual selection');
        }
      } else {
        console.warn('  ⚠ no Add to Cart button found on page');
      }
    } catch (err) {
      console.warn(`  ⚠ failed: ${err.message}`);
    }

    await page.close();
  }

  // ── Phase 4: Scrape cart page (with all products loaded) ──────────────────
  console.log('\n── Phase 4: Scraping cart ──');
  // Extra wait time so WooCommerce cart-fragments AJAX can finish updating totals.
  await scrapePage(CART_URL, 'cart', 4000);

  // ── Phase 5: Scrape checkout page ─────────────────────────────────────────
  console.log('\n── Phase 5: Scraping checkout ──');
  await scrapePage(CHECKOUT_URL, 'checkout', 3000);

  await browser.close();

  // ── Phase 6: Resolve CSS url() references, download missing assets ─────────
  console.log('\nResolving CSS url() references…');
  const { downloaded, rewritten } = await resolveCssAssets(urlToLocal, urlToCtType);
  console.log(`  Downloaded ${downloaded} missing asset(s), rewrote ${rewritten} CSS file(s).`);

  // ── Phase 7: Re-apply HTML URL rewrites if new assets were downloaded ──────
  if (downloaded > 0) {
    console.log('\nRe-applying URL rewrites to HTML files…');
    for (const htmlFile of fs.readdirSync(HTML_DIR)) {
      const p = path.join(HTML_DIR, htmlFile);
      try {
        const orig    = fs.readFileSync(p, 'utf8');
        const updated = rewriteUrls(orig, p, urlToLocal);
        if (updated !== orig) fs.writeFileSync(p, updated, 'utf8');
      } catch { /* skip */ }
    }
  }

  // ── Phase 8: Summary ──────────────────────────────────────────────────────
  fs.writeFileSync(PAGES_TXT, scrapedPages.join('\n'), 'utf8');

  const byExt = {};
  for (const [, p] of urlToLocal) {
    const e = path.extname(p).toLowerCase() || '(other)';
    byExt[e] = (byExt[e] || 0) + 1;
  }

  console.log('\n─────────────────────────────────────────────────');
  console.log(`Pages scraped : ${scrapedPages.length}`);
  console.log(`Assets saved  : ${urlToLocal.size}`);
  Object.entries(byExt).sort((a, b) => b[1] - a[1])
        .forEach(([e, n]) => console.log(`  ${e.padEnd(8)} ${n}`));
  console.log(`Output folder : ${OUT_DIR}`);
  console.log('Done.');
})();
