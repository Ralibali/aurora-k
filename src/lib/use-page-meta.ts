import { useContext, useLayoutEffect } from 'react';
import { PublicPageHeadContext, type PageMeta } from './public-page-head';

function ensureMeta(selector: string, attr: 'name' | 'property', key: string): HTMLMetaElement {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  return el;
}

function ensureCanonical(): HTMLLinkElement {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  return link;
}

export function usePageMeta({ title, description, canonical, ogImage, ogImageAlt, ogType = 'website', noindex = false }: PageMeta) {
  const head = useContext(PublicPageHeadContext);
  if (head) head.meta = { title, description, canonical, ogImage, ogImageAlt, ogType, noindex };

  useLayoutEffect(() => {
    document.title = title;
    document.head.querySelectorAll<HTMLScriptElement>('script[data-page-canonical]').forEach(script => {
      if (script.dataset.pageCanonical !== canonical) script.remove();
    });

    ensureMeta('meta[name="description"]', 'name', 'description').setAttribute('content', description);
    ensureCanonical().setAttribute('href', canonical);

    ensureMeta('meta[property="og:title"]', 'property', 'og:title').setAttribute('content', title);
    ensureMeta('meta[property="og:description"]', 'property', 'og:description').setAttribute('content', description);
    ensureMeta('meta[property="og:url"]', 'property', 'og:url').setAttribute('content', canonical);
    ensureMeta('meta[property="og:type"]', 'property', 'og:type').setAttribute('content', ogType);
    ensureMeta('meta[property="og:site_name"]', 'property', 'og:site_name').setAttribute('content', 'Aurora Transport');

    ensureMeta('meta[name="twitter:card"]', 'name', 'twitter:card').setAttribute('content', 'summary_large_image');
    ensureMeta('meta[name="twitter:title"]', 'name', 'twitter:title').setAttribute('content', title);
    ensureMeta('meta[name="twitter:description"]', 'name', 'twitter:description').setAttribute('content', description);

    if (ogImage) {
      ensureMeta('meta[property="og:image"]', 'property', 'og:image').setAttribute('content', ogImage);
      ensureMeta('meta[name="twitter:image"]', 'name', 'twitter:image').setAttribute('content', ogImage);
      if (ogImageAlt) {
        ensureMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt').setAttribute('content', ogImageAlt);
        ensureMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt').setAttribute('content', ogImageAlt);
      }
    }

    const robots = ensureMeta('meta[name="robots"]', 'name', 'robots');
    robots.setAttribute(
      'content',
      noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'
    );

    // Signalera till prerender-pluginet (vite.config.ts → renderAfterDocumentEvent)
    // att SEO-headen nu är komplett. Utan detta event föll förrenderingen tillbaka
    // på en 5s-timeout per route, vilket var långsamt och kunde fånga ofärdig HTML.
    if (typeof document !== 'undefined') {
      requestAnimationFrame(() => {
        document.dispatchEvent(new Event('aurora-seo-ready'));
      });
    }

  }, [title, description, canonical, ogImage, ogImageAlt, ogType, noindex]);
}
