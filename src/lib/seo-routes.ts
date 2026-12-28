import editorialArticles from '../content/editorial/articles.json';

export type SeoRoute = {
  path: string;
  priority: string;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  lastmod?: string;
};

export const SEO_ROUTES: SeoRoute[] = [
  ...editorialArticles.map(post => ({ path: `/blogg/${post.slug}`, priority: '0.8', changefreq: 'monthly' as const, lastmod: post.modifiedDate ?? post.publishDate })),
  { path: "/", priority: "1.0", changefreq: "weekly", lastmod: "2026-12-28" },
  { path: "/en", priority: "0.9", changefreq: "weekly", lastmod: "2026-12-15" },

  { path: "/fortnox", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/boka-demo", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/transportplanering", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/digital-foljesedel", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/tjanster", priority: "0.9", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/transportledningssystem", priority: "0.9", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/tidrapportering-transport", priority: "0.9", changefreq: "weekly", lastmod: "2026-12-23" },
  { path: "/vad-kostar-transportledningssystem", priority: "0.9", changefreq: "weekly", lastmod: "2026-12-23" },
  { path: "/coredination-alternativ", priority: "0.9", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/opter-alternativ", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/workify-alternativ", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/hogia-transport-alternativ", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/pindeliver-alternativ", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/alystra-alternativ", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/budtjanst-app", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/akeri-system", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/program-containeruthyrning", priority: "0.9", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/dispatch-system", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-15" },
  { path: "/kororder-app", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/transportbemanning", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-23" },
  { path: "/fraktsedel-mall", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/foljesedel-mall", priority: "0.8", changefreq: "monthly", lastmod: "2026-12-28" },

  { path: "/om-oss", priority: "0.7", changefreq: "monthly", lastmod: "2026-12-28" },
  { path: "/kontakt", priority: "0.7", changefreq: "monthly", lastmod: "2026-12-06" },

  { path: "/blogg", priority: "0.9", changefreq: "weekly" },
  { path: "/blogg/basta-dispatchsystemet-for-akeri-2026", priority: "0.8", changefreq: "monthly", lastmod: "2026-04-01" },
  { path: "/blogg/basta-transportledningssystemet-for-sma-akerier-2026", priority: "0.8", changefreq: "monthly", lastmod: "2026-11-30" },
  { path: "/blogg/hur-digitaliserar-man-sin-budtjanst", priority: "0.8", changefreq: "monthly", lastmod: "2026-03-28" },
  { path: "/blogg/dispatch-app-forare-transport", priority: "0.8", changefreq: "monthly", lastmod: "2026-03-16" },
  { path: "/blogg/bemanningsbolag-transport-system", priority: "0.8", changefreq: "monthly", lastmod: "2026-03-12" },
  { path: "/blogg/skillnad-tms-dispatch-system", priority: "0.8", changefreq: "monthly", lastmod: "2026-03-08" },
  { path: "/blogg/transportapp-utan-bindningstid", priority: "0.8", changefreq: "monthly", lastmod: "2026-03-04" },
  { path: "/blogg/digitalt-korordrersystem-fordelar", priority: "0.8", changefreq: "monthly", lastmod: "2026-02-28" },
  { path: "/blogg/byta-dispatchsystem-guide", priority: "0.8", changefreq: "monthly", lastmod: "2026-02-24" },

  { path: "/privacy", priority: "0.3", changefreq: "yearly", lastmod: "2026-12-06" },
  { path: "/villkor", priority: "0.3", changefreq: "yearly", lastmod: "2026-11-30" },
  { path: "/personuppgiftsbitradesavtal", priority: "0.3", changefreq: "yearly", lastmod: "2026-11-30" },
];

export const PRERENDER_ROUTES = SEO_ROUTES.map((route) => route.path);
