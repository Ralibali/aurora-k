import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const origin = 'https://auroratransport.se';
const time = '/tidrapportering-transport';
const price = '/vad-kostar-transportledningssystem';
const invoice = '/blogg/stam-av-transportunderlag-fore-fakturering';
const guide = '/blogg/basta-transportledningssystemet-for-sma-akerier-2026';
const alternatives = ['/alystra-alternativ', '/hogia-transport-alternativ', '/pindeliver-alternativ'];
const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
const sitemapDocument = new JSDOM(sitemap, { contentType: 'text/xml' }).window.document;
const updated = new Map([...sitemapDocument.querySelectorAll('url')].map(entry => [
  entry.querySelector('loc')?.textContent,
  entry.querySelector('lastmod')?.textContent ?? null,
]));
assert.equal(updated.get(origin + '/'), '2026-12-28', 'Use the actual homepage revision, never the build date');
for (const [url, revision] of updated) assert.match(revision ?? '', /^\d{4}-\d{2}-\d{2}$/, url);
for (const path of ['/login', '/register', '/boka', '/pris', '/priser', '/404.html', '/app.html']) {
  const name = path.endsWith('.html') ? path : path + '/index.html';
  const doc = new JSDOM(readFileSync('dist' + name, 'utf8')).window.document;
  assert.ok(!updated.has(origin + path), 'Must not list ' + path);
  assert.match(doc.querySelector('meta[name="robots"]').content, /noindex/);
  assert.notEqual(doc.querySelector('link[rel="canonical"]')?.href, origin + '/');
  if (path === '/boka') {
    assert.equal(doc.querySelectorAll('h1').length, 1);
    assert.equal(doc.querySelector('form'), null, 'A booking requires a company link');
  }
  if (path === '/pris' || path === '/priser') assert.equal(doc.querySelector('link[rel="canonical"]').href, origin + price);
}
// Two articles answered the same question as a product page. Their addresses now lead there.
for (const [from, to] of [
  ['/blogg/vad-kostar-ett-transportledningssystem', price],
  ['/blogg/transportledningssystem-for-sma-akerier', '/transportledningssystem'],
]) {
  const doc = new JSDOM(readFileSync('dist' + from + '/index.html', 'utf8')).window.document;
  assert.ok(!updated.has(origin + from), 'Must not list the merged article ' + from);
  assert.equal(doc.querySelector('meta[http-equiv="refresh"]').content, '0;url=' + to);
  assert.equal(doc.querySelector('link[rel="canonical"]').href, origin + to);
  assert.doesNotMatch(doc.querySelector('meta[name="robots"]').content, /noindex/, 'A noindex would stop the move');
}
assert.equal(updated.get(origin + '/villkor'), '2026-11-30', 'Use the recorded revision of the terms');
assert.match(updated.get(origin + invoice) ?? '', /^\d{4}-\d{2}-\d{2}$/, 'Keep dated article revisions');

function page(path) {
  const html = readFileSync('dist' + (path === '/' ? '' : path) + '/index.html', 'utf8');
  const document = new JSDOM(html).window.document;
  assert.equal(document.querySelectorAll('h1').length, 1, path + ' needs exactly one H1');
  assert.equal(document.querySelector('h1').closest('[aria-hidden="true"]'), null, path + ' has hidden content');
  assert.equal(document.querySelectorAll('link[rel="canonical"]').length, 1);
  assert.equal(document.querySelector('link[rel="canonical"]').href, origin + path);
  assert.ok(sitemap.includes('<loc>' + origin + path + '</loc>'), 'Missing sitemap URL ' + path);
  return document;
}

function hasLink(document, path) {
  assert.ok([...document.querySelectorAll('a[href]')].some(a => a.getAttribute('href') === path), 'Missing internal link ' + path);
}

for (const path of ['/finnsinte123', '/en/finnsinte', '/login', '/admin/assignments']) {
  const fallback = page('/');
  runInNewContext(fallback.getElementById('app-fallback-head').textContent, {
    document: fallback, location: { pathname: path },
  });
  assert.match(fallback.querySelector('meta[name="robots"]').content, /noindex/);
  assert.equal(fallback.querySelector('link[rel="canonical"],link[hreflang],script[data-page-canonical]'), null);
  // The home page must not flash by when a driver or customer opens a deep link.
  runInNewContext(fallback.getElementById('app-fallback-body').textContent, {
    document: fallback, location: { pathname: path }, localStorage: { getItem: () => null }, matchMedia: () => ({ matches: false }),
  });
  assert.equal(fallback.querySelector('#root h1'), null, 'The home page is left on ' + path);
  assert.equal(fallback.querySelectorAll('#root > .marketing-page').length, path.startsWith('/admin') ? 0 : 1, 'Wrong backdrop on ' + path);
}
const home = page('/');
for (const path of [time, price, invoice, '/transportplanering', '/kororder-app', ...alternatives]) hasLink(home, path);
for (const [doc, lang] of [[home, 'sv'], [page('/en'), 'en']]) {
  assert.equal(doc.documentElement.lang, lang);
  const title = doc.querySelector('h1#home-title.hero-topic');
  assert.equal(title?.textContent, lang === 'sv' ? 'Transportledningssystem för små åkerier' : 'Transport management for small Swedish hauliers');
  assert.equal(title.nextElementSibling?.matches('p.hero-title'), true);
  assert.equal(title.nextElementSibling.textContent, lang === 'sv' ? 'Allt ditt åkeri behöver, på ett ställe.' : 'Your transport business, in one place.');
  const demoLink = doc.querySelector('.hero-start a')?.getAttribute('href');
  if (lang === 'sv') assert.equal(demoLink, '/boka-demo');
  else assert.match(demoLink, /^mailto:info@auroramedia\.se\?subject=/);
  for (const [language, path] of [['sv', '/'], ['en', '/en'], ['x-default', '/']]) {
    const links = doc.querySelectorAll('link[hreflang="' + language + '"]');
    assert.equal(links.length, 1);
    assert.equal(links[0].href, origin + path);
  }
}
// The buying guides must be readable before the client bundle has loaded.
for (const path of [
  '/tjanster', '/transportledningssystem', '/budtjanst-app', '/akeri-system', '/dispatch-system',
  '/transportplanering', '/digital-foljesedel', '/kororder-app', '/transportbemanning', '/program-containeruthyrning',
]) {
  const doc = page(path);
  assert.ok(doc.querySelectorAll('#root h2').length >= 2, path + ' missing the full guide');
  hasLink(doc, '/');
}
// These articles previously shipped only a hidden title and excerpt. Their
// actual guide, links and article metadata must be present without JavaScript.
const articleHeadings = {
  'basta-dispatchsystemet-for-akeri-2026': 'Vad är ett dispatchsystem?',
  'hur-digitaliserar-man-sin-budtjanst': 'Steg 1 – Kartlägg flödet du har idag',
  'dispatch-app-forare-transport': 'Vad gör en förare-app bra?',
  'bemanningsbolag-transport-system': 'Utmaningarna du känner igen',
  'skillnad-tms-dispatch-system': 'TMS – Transport Management System',
  'transportapp-utan-bindningstid': 'Varför bindningstider finns',
  'digitalt-korordrersystem-fordelar': 'Kostnaden av att inte digitalisera',
  'byta-dispatchsystem-guide': 'Steg 1 – Definiera varför du byter',
};
for (const [slug, heading] of Object.entries(articleHeadings)) {
  const doc = page('/blogg/' + slug);
  const article = doc.querySelector('main article');
  assert.ok(article, slug + ' missing the visible article');
  assert.equal(article.closest('[aria-hidden="true"]'), null, slug + ' has hidden article text');
  assert.ok([...article.querySelectorAll('h2')].some(node => node.textContent === heading), slug + ' missing its guide sections');
  assert.ok(article.querySelectorAll('p').length >= 4, slug + ' has only an excerpt');
  hasLink(doc, '/blogg');
  assert.ok(article.querySelector('.journal-article-cta a')?.getAttribute('href')?.startsWith('/'), slug + ' missing its next step');
  const articles = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .map(script => JSON.parse(script.textContent)).filter(node => node['@type'] === 'BlogPosting');
  assert.equal(articles.length, 1, slug + ' needs one article schema');
  assert.equal(articles[0].headline, doc.querySelector('h1').textContent);
  assert.equal(articles[0].mainEntityOfPage['@id'], origin + '/blogg/' + slug);
}
const priceGuide = page(price);
const graph = [...priceGuide.querySelectorAll('script[type="application/ld+json"]')]
  .map(script => JSON.parse(script.textContent))
  .find(node => node['@graph'])['@graph'];
const offer = graph.find(node => node['@type'] === 'SoftwareApplication').offers;
const components = offer.priceSpecification.priceComponent;
assert.deepEqual(components.map(item => [item.price, item.priceCurrency, item.valueAddedTaxIncluded]), [
  [449, 'SEK', false], [3500, 'SEK', false],
]);
assert.equal(components[0].unitCode, 'MON');
assert.equal(components[1].priceComponentType, 'https://schema.org/ActivationFee');
const monthlyFee = components[0].price;
const setupFee = components[1].price;
const sek = amount => amount.toLocaleString('sv-SE').replaceAll('\u00a0', ' ') + ' kr';
const facts = readFileSync('dist/llms.txt', 'utf8');
assert.ok(facts.includes(sek(monthlyFee) + '/månad') && facts.includes(sek(setupFee)), 'Public facts must include both price components');
assert.match(facts, /exklusive moms/);
assert.match(facts, /\[Boka demo\]\(\/boka-demo\)/);
const costs = priceGuide.querySelector('table[aria-labelledby="arskostnad"]');
assert.ok(costs && priceGuide.getElementById('arskostnad'));
assert.deepEqual([...costs.querySelectorAll('thead th')].map(cell => cell.textContent), ['Kostnad exkl. moms', 'Första året', 'Följande år']);
assert.match(costs.querySelector('tbody th').textContent, new RegExp('12 × ' + sek(monthlyFee)));
assert.deepEqual([...costs.querySelectorAll('tbody tr, tfoot tr')].map(row => [...row.querySelectorAll('td')].map(cell => cell.textContent)), [
  [sek(12 * monthlyFee), sek(12 * monthlyFee)],
  [sek(setupFee), sek(0)],
  [sek(12 * monthlyFee + setupFee), sek(12 * monthlyFee)],
]);
assert.match(priceGuide.querySelector('#arskostnad + p').textContent, /14 dagar.*tolv betalda månader/i);
for (const path of ['/boka-demo', '/kororder-app', '/villkor']) hasLink(priceGuide, path);
// One page per search: the work order page answers "körorder", the report page answers "tidrapport".
const orderApp = page('/kororder-app');
assert.match(orderApp.title, /körorder/i);
assert.doesNotMatch(orderApp.title, /tidrapport/i, 'The time report page answers that search');
assert.match(orderApp.querySelector('main h2').textContent, /vad ska stå på en körorder/i);
assert.match(orderApp.querySelector(`main section:first-of-type p a[href="${time}"]`)?.textContent ?? '', /tidrapport/i, 'Keep the route to time reporting in the introduction');
const orderPrice = orderApp.querySelector(`main p a[href="${price}"]`)?.closest('p')?.textContent ?? '';
assert.ok(orderPrice.includes(sek(monthlyFee)) && orderPrice.includes(sek(setupFee)), 'Keep the price link and both fees');
assert.match(orderPrice, /exkl\. moms/);
const report = page(time);
assert.equal(report.querySelector('h1').textContent, 'Tidrapportering för transport och åkeri');
assert.match(report.title, /tidrapportering.*transport.*app/i);
assert.ok(report.title.length <= 60);
assert.ok(report.querySelector('#innehall a[href^="https://www.transportstyrelsen.se/"]'), 'Working time rules need their source');
assert.equal(report.querySelectorAll('#innehall tbody tr').length, 5);
assert.equal(report.querySelectorAll('#appar tbody tr').length, 3);
hasLink(report, '#rakna-timmar');
assert.match(report.querySelector('#rakna-timmar output').textContent, /3 h 30 min efter rast.*3,50 h/);
assert.match(report.querySelector('meta[name="description"]').content, /Transportstyrelsen/);
const images = [...report.querySelectorAll('figure img')];
assert.equal(new Set(images.map(image => image.src)).size, 3);
for (const image of images) assert.ok(image.alt && existsSync('dist' + image.getAttribute('src')));
const faq = JSON.parse(report.querySelector('[data-jsonld-id="time-report-faq"]').textContent);
assert.deepEqual(faq.mainEntity.map(q => [q.name, q.acceptedAnswer.text]), [...report.querySelectorAll('details')].map(el => [el.querySelector('summary').textContent, el.querySelector('p').textContent]));
for (const path of [price, invoice, '/boka-demo', '/blogg/dokumentera-vantetid-transportuppdrag', '/blogg/transportunderlag-pass-over-midnatt']) hasLink(report, path);
for (const path of [guide, ...alternatives]) {
  const doc = page(path);
  assert.equal(doc.querySelectorAll('tbody tr').length, path === guide ? 4 : 2);
  assert.match(doc.querySelector('h2').textContent, /åkeri\?/);
  hasLink(doc, price);
}
for (const path of ['/opter-alternativ', '/workify-alternativ', '/coredination-alternativ']) hasLink(page(path), price);
assert.match(page(invoice).querySelector('h1').textContent, /Fakturaunderlag/);
assert.match(priceGuide.querySelector('h1 + p').textContent, /449 kr.*3 500 kr/);
const booking = page('/boka-demo');
assert.match(booking.querySelector('h1').textContent, /15 minuter/);
assert.ok(booking.querySelector('a[href^="mailto:info@auroramedia.se?subject="]'));
assert.match(page('/fortnox').querySelector('h1').textContent, /Fortnox/);
// Google showed other pages for "åkerisystem". Keep one full answer and the links that lead to it.
const haulier = page('/akeri-system');
assert.match(haulier.title, /^Åkerisystem/);
assert.ok(haulier.title.length <= 60);
assert.equal(haulier.querySelectorAll('#ingar dl > div').length, 5, 'Show what is included and what is not');
assert.match(haulier.querySelector('#pris output').textContent, /8 888 kr/, 'The price example must work without JavaScript');
for (const path of [price, time, guide, '/transportplanering', '/kororder-app', '/fortnox', '/transportledningssystem']) hasLink(haulier, path);
for (const path of ['/', '/om-oss', '/budtjanst-app', '/fortnox', guide]) {
  assert.ok(page(path).querySelector('main a[href="/akeri-system"]'), 'Missing body link to /akeri-system on ' + path);
}
// The templates must state what the law requires and work as a form before anyone downloads a file.
for (const [path, word] of [['/fraktsedel-mall', 'Fraktsedel'], ['/foljesedel-mall', 'Följesedel']]) {
  const doc = page(path);
  assert.ok(doc.title.startsWith(word + ' mall') && doc.title.length <= 60, doc.title);
  assert.ok(doc.querySelectorAll('#mall form input, #mall form textarea').length >= 10, path + ' needs its form');
}
const consignment = page('/fraktsedel-mall');
assert.ok(consignment.querySelector('main a[href^="https://data.riksdagen.se/"]'), 'Legal requirements need their source');
const tms = page('/transportledningssystem');
assert.equal(tms.querySelectorAll('#pris h3').length, 4, 'Compare four ways to charge');
assert.ok(tms.querySelectorAll('#pris a[href^="https://"]').length >= 3, 'Competitor prices need their source');
const badge = page('/').querySelector('footer a[href="https://saaskatalogen.se/saas/auroratransport"]');
assert.ok(badge && !badge.hasAttribute('rel'), 'SaaSkatalogen needs a plain link in the served homepage');
const linked = new Set();
for (const url of updated.keys()) {
  const path = new URL(url).pathname;
  const doc = page(path);
  for (const link of doc.querySelectorAll('a[href^="/"]')) {
    const target = link.getAttribute('href').split(/[?#]/)[0] || '/';
    if (target !== path) linked.add(target);
  }
  // A closed accordion leaves its answer out of the HTML, so a search engine never reads it.
  assert.equal(doc.querySelector('main button[aria-expanded="false"]:not([aria-haspopup])'), null, 'Hidden answer on ' + path + ', use MarketingFaq');
  const nodes = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .flatMap(script => { const data = JSON.parse(script.textContent); return data['@graph'] ?? [data]; });
  assert.equal(nodes.filter(n => n['@type'] === 'SoftwareApplication').length, 1, 'Duplicate application schema on ' + path);
  if (path === '/' || path === '/coredination-alternativ') {
    const questions = nodes.find(n => n['@type'] === 'FAQPage').mainEntity;
    const visible = [...doc.querySelectorAll('details')].map(el => [el.querySelector('summary')?.textContent, el.querySelector('p')?.textContent]);
    for (const q of questions) assert.ok(visible.some(([title, body]) => title === q.name && body === q.acceptedAnswer.text), q.name);
  }
  if (path.startsWith('/blogg/') || path.endsWith('-alternativ') || ['/','/akeri-system','/budtjanst-app','/dispatch-system','/transportplanering'].includes(path)) {
    const shot = doc.querySelector('img[src^="/images/produkt/"],img[src^="/images/tidrapport/"]');
    assert.ok(shot?.alt && existsSync('dist' + shot.getAttribute('src')), 'Missing product screenshot on ' + path);
  }
  if (['/kororder-app','/transportplanering','/transportledningssystem'].includes(path)) assert.ok(doc.title.length <= 60, doc.title);
}
for (const url of updated.keys()) assert.ok(linked.has(new URL(url).pathname), 'No other page links to ' + url);
for (const path of linked) assert.ok(!path.startsWith('/blogg/') || updated.has(origin + path), 'Link to an article that has moved: ' + path);
console.log('Söksidor verifierade i byggd HTML: rubriker, länkar, priser, appbilder, FAQ, canonical, språkalternativ och sitemap.');
