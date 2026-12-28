#!/usr/bin/env node
/**
 * Statisk SEO-förrendering för Aurora Transport.
 *
 * Körs efter `vite build` och skriver `dist/<route>/index.html` för varje publik
 * route. Varje fil får:
 *  - rätt <title>, <meta name="description">, <link rel="canonical">
 *  - rätt og:title / og:description / og:url / og:type
 *  - rätt twitter:title / twitter:description
 *  - crawlbar HTML i <div id="root"> (H1, intro, ev. BlogPosting JSON-LD)
 *
 * SPA:n hydrerar ovanpå den statiska markupen och tar över på klienten.
 *
 * Detta ersätter den tidigare Puppeteer-baserade lösningen (krävde Chrome i
 * byggmiljön). Sökmotorer och sociala crawlers ser nu fullständig HTML
 * omedelbart, utan headless browser-beroenden.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";
import { loadBlogPosts } from "./lib/blog-posts.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DIST = resolve(ROOT, "dist");
const TEMPLATE_PATH = resolve(DIST, "index.html");
const BASE_URL = "https://auroratransport.se";

// ---------- Statiska publika sidor ------------------------------------------
// Title/description speglar respektive sidas usePageMeta exakt (annars uppstår
// canonical/title-mismatch mellan statisk HTML och hydrerad SPA).
const STATIC_PAGES = [
  { route: "/", component: "LandingPageV3" },
  { route: "/en", component: "LandingPageV3" },
  { route: "/boka-demo", component: "../components/MobileConversionShell", entry: "StandaloneDemoPage" },
  { route: "/fortnox", component: "FortnoxPage" },
  { route: "/tjanster", component: "TjansterPage" },
  { route: "/transportledningssystem", component: "TransportledningssystemPage" },
  { route: "/tidrapportering-transport", component: "TidrapporteringTransportPage" },
  { route: "/vad-kostar-transportledningssystem", component: "VadKostarTransportledningssystemPage" },
  { route: "/coredination-alternativ", component: "CoredinationAlternativPage" },
  { route: "/opter-alternativ", component: "KonkurrentAlternativPage" },
  { route: "/workify-alternativ", component: "KonkurrentAlternativPage" },
  { route: "/hogia-transport-alternativ", component: "BuyerComparisonPage" },
  { route: "/pindeliver-alternativ", component: "BuyerComparisonPage" },
  { route: "/alystra-alternativ", component: "BuyerComparisonPage" },
  { route: "/budtjanst-app", component: "BudtjanstAppPage" },
  { route: "/akeri-system", component: "AkeriSystemPage" },
  { route: "/program-containeruthyrning", component: "ContaineruthyrningPage" },
  { route: "/dispatch-system", component: "DispatchSystemPage" },
  { route: "/transportplanering", component: "TransportplaneringPage" },
  { route: "/digital-foljesedel", component: "DigitalFoljesedelPage" },
  { route: "/kororder-app", component: "KororderAppPage" },
  { route: "/transportbemanning", component: "TransportbemanningPage" },
  { route: "/fraktsedel-mall", component: "FraktsedelMallPage" },
  { route: "/foljesedel-mall", component: "FoljesedelMallPage" },
  { route: "/om-oss", component: "AboutPage" },
  { route: "/kontakt", component: "ContactPage" },
  { route: "/blogg", component: "BlogIndex" },
  { route: "/privacy", component: "PrivacyPage" },
  { route: "/villkor", component: "TermsPage" },
  { route: "/personuppgiftsbitradesavtal", component: "DpaPage" },
];

// Render the existing article components, just like their client-side routes.
// Older articles keep their full text in TSX rather than editorial sections.
const BLOG_COMPONENTS = {
  "basta-transportledningssystemet-for-sma-akerier-2026": "BlogBastaTransportledningssystemSmaaAkerier",
  "basta-dispatchsystemet-for-akeri-2026": "BlogBastaDispatch",
  "hur-digitaliserar-man-sin-budtjanst": "BlogDigitaliseraBudtjanst",
  "dispatch-app-forare-transport": "BlogDispatchAppForare",
  "bemanningsbolag-transport-system": "BlogBemanningsbolag",
  "skillnad-tms-dispatch-system": "BlogTmsVsDispatch",
  "transportapp-utan-bindningstid": "BlogUtanBindningstid",
  "digitalt-korordrersystem-fordelar": "BlogDigitaltKororder",
  "byta-dispatchsystem-guide": "BlogBytaDispatch",
};

// ---------- HTML-helpers -----------------------------------------------------
function escapeHtml(input) {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(input) {
  return escapeHtml(input);
}

function setOrInsertTitle(html, title) {
  const safe = escapeHtml(title);
  if (/<title>[\s\S]*?<\/title>/.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/, `<title>${safe}</title>`);
  }
  return html.replace("</head>", `  <title>${safe}</title>\n</head>`);
}

function setOrInsertMetaByName(html, name, content) {
  const safe = escapeAttr(content);
  const regex = new RegExp(
    `<meta\\s+name=["']${name}["'][^>]*>`,
    "i"
  );
  const tag = `<meta name="${name}" content="${safe}" />`;
  if (regex.test(html)) return html.replace(regex, tag);
  return html.replace("</head>", `  ${tag}\n</head>`);
}

function setOrInsertMetaByProperty(html, property, content) {
  const safe = escapeAttr(content);
  const regex = new RegExp(
    `<meta\\s+property=["']${property}["'][^>]*>`,
    "i"
  );
  const tag = `<meta property="${property}" content="${safe}" />`;
  if (regex.test(html)) return html.replace(regex, tag);
  return html.replace("</head>", `  ${tag}\n</head>`);
}

function setOrInsertCanonical(html, href) {
  const safe = escapeAttr(href);
  const tag = `<link rel="canonical" href="${safe}" />`;
  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
    return html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, tag);
  }
  return html.replace("</head>", `  ${tag}\n</head>`);
}

// Hosten och service workern svarar med startsidans fil på okända adresser. Töm den före
// första målningen, så att en förare eller kund aldrig ser startsidan blinka förbi.
let workspacePath = "";
const clearHome = () => `<script id="app-fallback-body">
      (function () {
        if (location.pathname === '/' || location.pathname === '/index.html') return;
        var workspace = ${workspacePath}.test(location.pathname);
        document.getElementById('root').innerHTML = workspace ? '' : '<div class="marketing-page"></div>';
        if (!workspace) return;
        var theme = null;
        try { theme = localStorage.getItem('theme'); } catch (error) { /* Följ systemets tema. */ }
        if (theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)) {
          document.documentElement.classList.add('dark');
          document.documentElement.style.colorScheme = 'dark';
        }
      })();
    </script>`;

function injectBodyContent(html, contentHtml, after = "") {
  // Vite emitterar tomt <div id="root"></div>. Vi fyller den med crawlbar HTML
  // som React sedan hydrerar ovanpå (tomt root → React tar över helt på client).
  return html.replace(/<div id="root">\s*<\/div>/, () => `<div id="root">${contentHtml}</div>${after}`);
}

function injectJsonLd(html, jsonLd, id, canonical) {
  const attribute = id ? ` data-jsonld-id="${escapeAttr(id)}"` : '';
  const script = `<script type="application/ld+json"${attribute} data-page-canonical="${escapeAttr(canonical)}">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>`;
  return html.replace("</head>", () => `  ${script}\n</head>`);
}

// ---------- Sidrendering -----------------------------------------------------
function renderStaticBody({ h1, paragraphs, breadcrumbs }) {
  const crumbs = breadcrumbs
    ? `<nav aria-label="Brödsmulor"><ol>${breadcrumbs
        .map(
          (c) =>
            `<li><a href="${escapeAttr(c.url)}">${escapeHtml(c.name)}</a></li>`
        )
        .join("")}</ol></nav>`
    : "";
  const body = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  // Sätt aria-hidden för att inte dubbeluppläsas av skärmläsare efter hydration.
  return `<div data-prerendered="true" aria-hidden="true" style="position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden;">${crumbs}<h1>${escapeHtml(h1)}</h1>${body}</div>`;
}

function buildBreadcrumbJsonLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function renderPage(template, opts) {
  const {
    route,
    title,
    description,
    canonical,
    ogType = "website",
    bodyHtml,
    extraJsonLd = [],
  } = opts;

  let html = template;
  html = setOrInsertTitle(html, title);
  html = setOrInsertMetaByName(html, "description", description);
  if (canonical) html = setOrInsertCanonical(html, canonical);
  else html = html.replace(/<link rel="canonical"[^>]*>/i, '');

  html = setOrInsertMetaByProperty(html, "og:title", title);
  html = setOrInsertMetaByProperty(html, "og:description", description);
  if (canonical) html = setOrInsertMetaByProperty(html, "og:url", canonical);
  else html = html.replace(/<meta property="og:url"[^>]*>/i, '');
  html = setOrInsertMetaByProperty(html, "og:type", ogType);

  html = setOrInsertMetaByName(html, "twitter:title", title);
  html = setOrInsertMetaByName(html, "twitter:description", description);

  // Apply the same indexing directive as the client route.
  html = setOrInsertMetaByName(
    html,
    "robots",
    opts.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"
  );

  if (opts.language) {
    html = html.replace(/<html lang="[^"]*"/, `<html lang="${escapeAttr(opts.language)}"`);
    html = setOrInsertMetaByProperty(html, "og:locale", opts.language === "en" ? "en_GB" : "sv_SE");
  }
  for (const [lang, href] of Object.entries(opts.alternates ?? {})) {
    html = html.replace("</head>", `<link rel="alternate" hreflang="${escapeAttr(lang)}" href="${escapeAttr(href)}" data-hreflang-managed="1" />
</head>`);
  }
  for (const [id, ld] of Object.entries(opts.jsonLd ?? {})) {
    html = injectJsonLd(html, ld, id, canonical);
  }
  for (const ld of extraJsonLd) {
    const id = ld["@type"] === "BreadcrumbList" ? "breadcrumb" : "blogposting-" + route.split("/").pop();
    html = injectJsonLd(html, ld, id, canonical);
  }

  if (bodyHtml) {
    html = injectBodyContent(html, bodyHtml, route === "/" || route === "/app.html" ? clearHome() : "");
  }

  if (route === "/") {
    // Some SPA hosts return index.html for every unknown path. Remove home
    // metadata immediately, even while the route bundle is still loading.
    html = html.replace("</head>", `<script id="app-fallback-head">
      if (location.pathname !== '/' && location.pathname !== '/index.html') {
        document.querySelector('meta[name="robots"]').content = 'noindex, nofollow';
        document.querySelectorAll('link[rel="canonical"],link[hreflang],meta[property="og:url"],script[data-page-canonical]').forEach(node => node.remove());
        document.title = 'Aurora Transport';
      }
    </script></head>`);
  }

  if (route === "/" || route === "/en") {
    const criticalCss = readFileSync(resolve(ROOT, "src/home-design.css"), "utf8");
    html = html.replace(/<link\b([^>]*rel="stylesheet"[^>]*)>/g, '<link $1 media="print" onload="this.media=\'all\'">')
      .replace("</head>", () => `<style data-home-critical>${criticalCss}</style></head>`);
  }

  // route → dist/<route>/index.html (root → dist/index.html som skrivs sist)
  const relPath =
    route === "/" ? "index.html" : route.endsWith(".html") ? route.slice(1) : `${route.replace(/^\//, "")}/index.html`;
  const outFile = resolve(DIST, relPath);
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, html, "utf8");
  return outFile;
}

// ---------- Main -------------------------------------------------------------
async function generate(server) {
  if (!existsSync(TEMPLATE_PATH)) {
    console.warn(
      `[generate-static-pages] Hittade ingen dist/index.html – kör vite build först. Hoppar över.`
    );
    return;
  }

  let template = readFileSync(TEMPLATE_PATH, "utf8");

  // Rensa Twitter-handle som inte finns – annars länkar previews till tomt konto.
  template = template.replace(
    /\s*<meta\s+name=["']twitter:site["'][^>]*>\s*\n?/i,
    "\n"
  );

  const written = [];
  const posts = loadBlogPosts(resolve(ROOT, "src/lib/blog-data.ts"));

  workspacePath = String((await server.ssrLoadModule("/src/lib/workspace-path.ts")).WORKSPACE_PATH);
  const { renderPublicPage } = await server.ssrLoadModule("/scripts/render-public-page.tsx");
  async function renderComponent(route, component, entry = "default") {
    const module = await server.ssrLoadModule(`/src/pages/${component}.tsx`);
    const page = renderPublicPage(module[entry], route);
    if (page.canonical !== BASE_URL + route) throw new Error("Wrong canonical on " + route);
    return renderPage(template, { route, ...page });
  }

  // 1) Statiska publika sidor
  for (const page of STATIC_PAGES) {
    if (page.component) {
      written.push(await renderComponent(page.route, page.component, page.entry));
      continue;
    }
    const canonical = `${BASE_URL}${page.route === "/" ? "/" : page.route}`;
    const breadcrumbs = [{ name: "Hem", url: `${BASE_URL}/` }];
    if (page.route !== "/") {
      breadcrumbs.push({ name: page.h1, url: canonical });
    }
    const bodyHtml = page.route === "/blogg" ? `<main style="max-width:70ch;margin:3rem auto;padding:1.5rem;font-family:system-ui;line-height:1.7"><a href="/">Hem</a><h1>${escapeHtml(page.h1)}</h1><p>${escapeHtml(page.description)}</p>${posts.map(post => `<article><h2><a href="/blogg/${escapeAttr(post.slug)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.publishDate)} · ${escapeHtml(post.readTime)}</p><p>${escapeHtml(post.excerpt)}</p></article>`).join("")}</main>` : renderStaticBody({
      h1: page.h1,
      paragraphs: page.body,
      breadcrumbs,
    });
    const out = renderPage(template, {
      route: page.route,
      title: page.title,
      description: page.description,
      canonical,
      ogType: "website",
      bodyHtml,
      extraJsonLd:
        page.route === "/" ? [] : [buildBreadcrumbJsonLd(breadcrumbs)],
    });
    written.push(out);
  }

  // 2) Bloggposter
  for (const post of posts) {
    const route = `/blogg/${post.slug}`;
    const component = BLOG_COMPONENTS[post.slug];
    if (component) {
      written.push(await renderComponent(route, `blog/${component}`));
      continue;
    }
    if (!post.sections?.length) {
      throw new Error(`Missing full article content for ${route}; provide sections or an article component.`);
    }
    written.push(await renderComponent(route, 'blog/EditorialBlogPost'));
  }

  // Account forms must not be usable before the JS submit handler is present.
  // Never publish the homepage's canonical or its marketing copy on these URLs.
  written.push(await renderComponent('/boka', 'PublicBookingPage'));
  for (const [route, title] of [['/login', 'Logga in'], ['/register', 'Skapa konto'], ['/app.html', 'Arbetsyta']]) {
    written.push(renderPage(template, {
      route, title: title + ' | Aurora Transport', description: title + ' i Aurora Transport.',
      canonical: route === '/app.html' ? null : BASE_URL + route, noindex: true,
      bodyHtml: '<main' + (route === '/app.html' ? '' : ' class="marketing-page"') + ' style="display:grid;min-height:100vh;place-content:center;text-align:center"><h1>' + title + '</h1><p role="status">Laddar sidan…</p></main>',
    }));
  }
  written.push(renderPage(template, {
    route: '/404.html', title: 'Sidan hittades inte | Aurora Transport',
    description: 'Sidan saknas eller har flyttats.', canonical: null, noindex: true,
    bodyHtml: '<div class="marketing-page"><main class="marketing-container marketing-not-found"><p class="marketing-eyebrow">404, sidan saknas</p><h1>Sidan hittades inte.</h1><p><a class="marketing-text-link" href="/">Till startsidan</a></p></main></div>',
  }));
  // The host serves files, so an old address moves with an immediate refresh and the new canonical.
  // Merged articles stay indexable: a noindex would stop the move from passing on.
  const price = '/vad-kostar-transportledningssystem';
  for (const [route, target, noindex] of [
    ['/pris', price, true],
    ['/priser', price, true],
    ['/blogg/vad-kostar-ett-transportledningssystem', price, false],
    ['/blogg/transportledningssystem-for-sma-akerier', '/transportledningssystem', false],
  ]) {
    const redirect = template.replace('</head>', '<meta http-equiv="refresh" content="0;url=' + target + '" /></head>');
    written.push(renderPage(redirect, {
      route, title: target === price ? 'Priser | Aurora Transport' : 'Transportledningssystem | Aurora Transport',
      description: target === price ? 'Se pris och startavgift för Aurora Transport.' : 'Se vad ett transportledningssystem är.',
      canonical: BASE_URL + target, noindex, bodyHtml: '<main class="marketing-page" style="display:grid;min-height:100vh;place-content:center"><a class="marketing-text-link" href="' + target + '">' + (target === price ? 'Se priser' : 'Läs guiden') + '</a></main>',
    }));
  }

  console.log(
    `\n✓ [generate-static-pages] Skrev ${written.length} statiska SEO-sidor till dist/.\n`
  );
}

// Render public components with inert client configuration. No account or backend access is required.
process.env.NODE_ENV = "production";
const server = await createServer({
  configFile: false,
  mode: "production",
  appType: "custom",
  resolve: { alias: { "@": resolve(ROOT, "src") } },
  esbuild: { jsx: "automatic", jsxDev: false },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, entries: [] },
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("https://prerender.invalid"),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify("prerender"),
  },
});
try {
  await generate(server);
} finally {
  await server.close();
}
