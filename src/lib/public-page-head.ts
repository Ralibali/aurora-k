import { createContext } from 'react';

export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  ogImage?: string;
  ogImageAlt?: string;
  ogType?: string;
  noindex?: boolean;
}

// One collector per page during the static build. Client routes update document.head directly.
export interface PublicPageHead {
  meta?: PageMeta;
  language?: string;
  alternates?: Record<string, string>;
  jsonLd: Record<string, unknown>;
}

export const PublicPageHeadContext = createContext<PublicPageHead | null>(null);
