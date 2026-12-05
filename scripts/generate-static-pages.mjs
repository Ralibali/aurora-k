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
import { renderEditorialArticle } from './editorial-html.mjs';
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
  { route: "/boka", component: "PublicBookingPage" },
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
  { route: "/dispatch-system", component: "DispatchSystemPage" },
  { route: "/transportplanering", component: "TransportplaneringPage" },
  { route: "/digital-foljesedel", component: "DigitalFoljesedelPage" },
  { route: "/kororder-app", component: "KororderAppPage" },
  { route: "/transportbemanning", component: "TransportbemanningPage" },
  {
    route: "/om-oss",
    title: "Om Aurora Transport — Svenskt transportledningssystem",
    description:
      "Aurora Transport utvecklas av Aurora Media AB (559272-0220). Läs om företaget, vår vision och varför vi bygger Sveriges smartaste transportledningssystem.",
    h1: "Om Aurora Transport",
    body: [
      "Aurora Transport utvecklas av Aurora Media AB (org.nr 559272-0220). Vi bygger transportledningssystem för svenska åkerier, budfirmor och bemanningsföretag inom transport.",
      "Vår vision är ett enkelt, prisvärt och modernt system som transportföretag faktiskt vill använda – utan långa avtal, dyra implementationer eller pris-per-användare.",
    ],
  },
  {
    route: "/kontakt",
    title: "Kontakta oss – Aurora Transport",
    description:
      "Intresserad av Aurora Transport? Fyll i formuläret så kontaktar vi dig för en personlig demo och genomgång.",
    h1: "Kontakta oss",
    body: [
      "Vill du veta mer om Aurora Transport eller boka en personlig demo? Fyll i formuläret så hör vi av oss inom en arbetsdag.",
      "Du kan också mejla info@auroramedia.se direkt om du föredrar det.",
    ],
  },
  {
    route: "/blogg",
    title: "Blogg – Aurora Transport | Guider för transportföretag",
    description:
      "Läs guider, jämförelser och tips om dispatchsystem, transportledning och digitalisering av budtjänst. Skrivet för svenska transportföretag.",
    h1: "Bloggen – guider för transportföretag",
    body: [
      "Här samlar vi guider, jämförelser och praktiska tips för svenska åkerier, budfirmor och transportbemanning. Allt skrivet för dig som driver verksamheten.",
      "Lär dig hur du väljer rätt dispatchsystem, vad ett TMS faktiskt bör kosta och hur du digitaliserar din budtjänst steg för steg.",
    ],
  },
  {
    route: "/privacy",
    title: "Integritetspolicy – Aurora Transport",
    description:
      "Läs om hur Aurora Transport hanterar personuppgifter, cookies och datasäkerhet i enlighet med GDPR.",
    h1: "Integritetspolicy",
    body: [
      "Aurora Transport hanterar personuppgifter i enlighet med GDPR. Här beskriver vi vilka uppgifter vi samlar in, varför vi gör det, hur länge vi sparar dem och vilka rättigheter du har.",
      "Personuppgiftsansvarig är Aurora Media AB (org.nr 559272-0220). Har du frågor – kontakta info@auroramedia.se.",
    ],
  },
  {
    route: "/villkor",
    title: "Allmänna villkor – Aurora Transport",
    description:
      "Allmänna villkor för Aurora Transport: provperiod, pris, betalning, uppsägning, ansvar och personuppgifter.",
    h1: "Allmänna villkor",
    body: [
      "Villkoren gäller när ett företag använder Aurora Transport från Aurora Media AB (org.nr 559272-0220). Avtalet ingås när kunden registrerar ett konto och godkänner villkoren.",
      "Aurora Transport kostar 449 kr per månad och 3 500 kr i uppstart, exkl. moms. Ingen bindningstid: prenumerationen kan sägas upp när som helst och gäller till periodens slut.",
    ],
  },
  {
    route: "/personuppgiftsbitradesavtal",
    title: "Personuppgiftsbiträdesavtal – Aurora Transport",
    description:
      "Personuppgiftsbiträdesavtal (PUB-avtal) för Aurora Transport enligt artikel 28 i dataskyddsförordningen, med underbiträden och säkerhetsåtgärder.",
    h1: "Personuppgiftsbiträdesavtal",
    body: [
      "Kunden är personuppgiftsansvarig och Aurora Media AB personuppgiftsbiträde för de personuppgifter som behandlas i Aurora Transport, till exempel förares positioner och leveransbevis.",
      "Avtalet beskriver instruktioner, säkerhetsåtgärder, underbiträden, incidenthantering och radering när avtalet upphör.",
    ],
  },
];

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

function injectBodyContent(html, contentHtml) {
  // Vite emitterar tomt <div id="root"></div>. Vi fyller den med crawlbar HTML
  // som React sedan hydrerar ovanpå (tomt root → React tar över helt på client).
  return html.replace(/<div id="root">\s*<\/div>/, () => `<div id="root">${contentHtml}</div>`);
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

function buildBlogPostingJsonLd(post, canonical) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    name: post.title,
    description: post.metaDescription,
    datePublished: post.publishDate,
    dateModified: post.modifiedDate ?? post.publishDate,
    inLanguage: "sv-SE",
    author: {
      "@type": "Person",
      name: "Christoffer Holstensson",
    },
    publisher: {
      "@type": "Organization",
      name: "Aurora Transport",
      logo: {
        "@type": "ImageObject",
        url: `${BASE_URL}/icon-512x512.png`,
      },
      parentOrganization: {
        "@type": "Organization",
        name: "Aurora Media AB",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonical,
    },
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
  html = setOrInsertCanonical(html, canonical);

  html = setOrInsertMetaByProperty(html, "og:title", title);
  html = setOrInsertMetaByProperty(html, "og:description", description);
  html = setOrInsertMetaByProperty(html, "og:url", canonical);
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
    html = injectBodyContent(html, bodyHtml);
  }

  if (route === "/" || route === "/en") {
    const criticalCss = readFileSync(resolve(ROOT, "src/home-design.css"), "utf8");
    html = html.replace(/<link\b([^>]*rel="stylesheet"[^>]*)>/g, '<link $1 media="print" onload="this.media=\'all\'">')
      .replace("</head>", () => `<style data-home-critical>${criticalCss}</style></head>`);
  }

  // route → dist/<route>/index.html (root → dist/index.html som skrivs sist)
  const relPath =
    route === "/" ? "index.html" : `${route.replace(/^\//, "")}/index.html`;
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
    if (post.slug === "basta-transportledningssystemet-for-sma-akerier-2026") {
      written.push(await renderComponent(route, "blog/BlogBastaTransportledningssystemSmaaAkerier"));
      continue;
    }
    const canonical = `${BASE_URL}${route}`;
    const breadcrumbs = [
      { name: "Hem", url: `${BASE_URL}/` },
      { name: "Blogg", url: `${BASE_URL}/blogg` },
      { name: post.title, url: canonical },
    ];
    const bodyHtml = post.sections ? renderEditorialArticle(post) : renderStaticBody({
      h1: post.title,
      paragraphs: [
        `Publicerad ${post.publishDate} · ${post.readTime} läsning.`,
        post.excerpt,
      ],
      breadcrumbs,
    });
    const out = renderPage(template, {
      route,
      title: post.seoTitle,
      description: post.metaDescription,
      canonical,
      ogType: "article",
      bodyHtml,
      extraJsonLd: [
        buildBreadcrumbJsonLd(breadcrumbs),
        buildBlogPostingJsonLd(post, canonical),
      ],
    });
    written.push(out);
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
