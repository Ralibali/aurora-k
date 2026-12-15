import { AnimatePresence } from 'framer-motion';
import { renderToStaticMarkup } from 'react-dom/server';
import { Routes, Route } from 'react-router-dom';
import { StaticRouter } from 'react-router-dom/server';
import { PublicPageHeadContext, type PublicPageHead } from '../src/lib/public-page-head';
import type { ComponentType } from 'react';

export function renderPublicPage(Page: ComponentType, route: string) {
  const head: PublicPageHead = { jsonLd: {} };
  const bodyHtml = renderToStaticMarkup(
    <StaticRouter location={route}>
      <PublicPageHeadContext.Provider value={head}>
        <AnimatePresence initial={false}>
          <Routes>
            <Route path={route.startsWith('/blogg/') ? '/blogg/:slug' : '*'} element={<Page />} />
          </Routes>
        </AnimatePresence>
      </PublicPageHeadContext.Provider>
    </StaticRouter>,
  );
  if (!head.meta) throw new Error('Missing page metadata for ' + route);
  return { bodyHtml, ...head, ...head.meta };
}
