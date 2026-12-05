/* Shared static navigation. Run from any directory: node scripts/build-navigation.cjs */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'shared/navigation.json'), 'utf8'));
const assetVersion = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'assets/site-navigation.css'))).update(fs.readFileSync(path.join(root, 'assets/site-navigation.js'))).digest('hex').slice(0, 12);
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function link(item, page, classes = '') {
  const current = item.href === page && !item.href.includes('#') ? ' aria-current="page"' : '';
  const external = item.external ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${classes}" href="${escape(item.href)}"${current}${external}>${escape(item.label)}</a>`;
}
function header(page) {
  return `<!-- site-header:start -->
  <a class="site-skip-link" href="#main-content">Skip to content</a>
  <header class="site-header" id="site-header">
    <div class="site-shell">
      <div class="site-brand-block">
        <a class="site-brand" href="/" aria-label="${escape(config.brand)} home"><img src="/favicon.png" width="28" height="28" alt="" /><span>${escape(config.brand)}</span></a>
        <p class="site-tagline">${escape(config.tagline)}</p>
      </div>
      <button class="site-menu-toggle" type="button" aria-expanded="false" aria-controls="site-main-navigation" hidden>Menu <span aria-hidden="true">☰</span></button>
      <nav class="site-menu" id="site-main-navigation" aria-label="Main navigation">
        ${config.header.map(item => link(item, page, 'site-nav-link')).join('\n        ')}
      </nav>
      <div class="site-header-actions" aria-label="Play options">
        ${config.actions.map(item => link(item, page, 'site-action site-action-' + item.style)).join('\n        ')}
      </div>
    </div>
  </header>
  <!-- site-header:end -->`;
}
function footer(page) {
  return `<!-- site-footer:start -->
  <footer class="site-footer" id="site-footer">
    <div class="site-footer-shell">
      <div class="site-footer-intro"><a class="site-brand" href="/"><img src="/favicon.png" width="26" height="26" alt="" /><span>${escape(config.brand)}</span></a><p>© <span id="y" data-site-year>2026</span> ${link(config.studio, page, 'site-studio-link')}</p></div>
      <nav class="site-footer-grid" aria-label="Footer navigation">
        ${config.footer.map(group => `<section class="site-footer-group" aria-label="${escape(group.label)}"><h2>${escape(group.label)}</h2><ul>${group.links.map(item => `<li>${link(item, page, 'site-footer-link')}</li>`).join('')}</ul></section>`).join('\n        ')}
      </nav>
      <div class="site-footer-bottom"><p>An unofficial community project. Not affiliated with or endorsed by the official OpenTTD team.</p></div>
    </div>
  </footer>
  <!-- site-footer:end -->`;
}
for (const page of config.pages) {
  const file = path.join(root, page.file);
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('<!-- site-header:start -->')) html = html.replace(/<!-- site-header:start -->[\s\S]*?<!-- site-header:end -->/, header(page.path));
  else {
    if (!/<header\b[^>]*>[\s\S]*?<\/header>/.test(html)) throw Error('Missing header: ' + page.file);
    html = html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/, header(page.path));
  }
  if (html.includes('<!-- site-footer:start -->')) html = html.replace(/<!-- site-footer:start -->[\s\S]*?<!-- site-footer:end -->/, footer(page.path));
  else {
    if (!/<footer\b[^>]*>[\s\S]*?<\/footer>/.test(html)) throw Error('Missing footer: ' + page.file);
    html = html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/, footer(page.path));
  }
  if (!html.includes('href="/assets/site-navigation.css')) html = html.replace('</head>', '  <link rel="stylesheet" href="/assets/site-navigation.css?v=' + assetVersion + '" />\n  <script src="/assets/site-navigation.js?v=' + assetVersion + '" defer></script>\n</head>');
  else html = html.replace(/(\/assets\/site-navigation\.(?:css|js))\?v=[^"']+/g, '$1?v=' + assetVersion);
  html = html.replace(/<main\b([^>]*)>/, (all, attrs) => /\bid=/.test(attrs) ? all : `<main id="main-content" tabindex="-1"${attrs}>`);
  html = html.replace(/getElementById\((['"])year\1\)/g, "getElementById('y')");
  const canonical = `<link rel="canonical" href="${escape(config.siteUrl + page.path)}" />`;
  if (/<link\b[^>]*rel="canonical"[^>]*>/.test(html)) html = html.replace(/<link\b[^>]*rel="canonical"[^>]*>/, canonical);
  else html = html.replace('</head>', '  ' + canonical + '\n</head>');
  fs.writeFileSync(file, html);
}
const sitemapPages = [...config.pages, ...config.sitemap.extraPages];
if (new Set(sitemapPages.map(page => page.path)).size !== sitemapPages.length) throw Error('Duplicate sitemap route');
for (const page of sitemapPages) if (!fs.existsSync(path.join(root, page.file))) throw Error('Missing sitemap page: ' + page.file);
fs.writeFileSync(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemapPages.map(page => `  <url><loc>${escape(config.siteUrl + page.path)}</loc><lastmod>${escape(page.lastmod || config.sitemap.lastmod)}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + config.siteUrl + '/sitemap.xml\n');
console.log('Built shared navigation for ' + config.pages.length + ' main pages.');
