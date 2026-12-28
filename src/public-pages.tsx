import { lazy, useState, type ComponentType } from 'react';
import { matchPath } from 'react-router-dom';

type PageModule = { default: ComponentType };

/** Like React.lazy, but a page that has already loaded renders at once instead of showing the loader. */
function publicPage(load: () => Promise<PageModule>) {
  let Loaded: ComponentType | null = null;
  const loadPage = async () => {
    const module = await load();
    Loaded = module.default;
    return module;
  };
  const LazyPage = lazy(loadPage);
  const Component = () => {
    // Choose once: switching component while the page is open would reset its forms.
    const [Page] = useState(() => Loaded ?? LazyPage);
    return <Page />;
  };
  return { Component, loadPage };
}

const TransportledningssystemPage = publicPage(() => import('./pages/TransportledningssystemPage'));
const TidrapporteringTransportPage = publicPage(() => import('./pages/TidrapporteringTransportPage'));
const VadKostarTransportledningssystemPage = publicPage(() => import('./pages/VadKostarTransportledningssystemPage'));
const CoredinationAlternativPage = publicPage(() => import('./pages/CoredinationAlternativPage'));
const KonkurrentAlternativPage = publicPage(() => import('./pages/KonkurrentAlternativPage'));
const BuyerComparisonPage = publicPage(() => import('./pages/BuyerComparisonPage'));
const TjansterPage = publicPage(() => import('./pages/TjansterPage'));
const FortnoxPage = publicPage(() => import('./pages/FortnoxPage'));
const ContactPage = publicPage(() => import('./pages/ContactPage'));
const AboutPage = publicPage(() => import('./pages/AboutPage'));
const PrivacyPage = publicPage(() => import('./pages/PrivacyPage'));
const TermsPage = publicPage(() => import('./pages/TermsPage'));
const DpaPage = publicPage(() => import('./pages/DpaPage'));
const BudtjanstAppPage = publicPage(() => import('./pages/BudtjanstAppPage'));
const AkeriSystemPage = publicPage(() => import('./pages/AkeriSystemPage'));
const TransportplaneringPage = publicPage(() => import('./pages/TransportplaneringPage'));
const DigitalFoljesedelPage = publicPage(() => import('./pages/DigitalFoljesedelPage'));
const KororderAppPage = publicPage(() => import('./pages/KororderAppPage'));
const TransportbemanningPage = publicPage(() => import('./pages/TransportbemanningPage'));
const DispatchSystemPage = publicPage(() => import('./pages/DispatchSystemPage'));
const AdsBudtjanstPage = publicPage(() => import('./pages/AdsBudtjanstPage'));
const AdsAkeriPage = publicPage(() => import('./pages/AdsAkeriPage'));
const AdsTransportPage = publicPage(() => import('./pages/AdsTransportPage'));
const AdsFlottaPage = publicPage(() => import('./pages/AdsFlottaPage'));
const BlogIndex = publicPage(() => import('./pages/BlogIndex'));
const EditorialBlogPost = publicPage(() => import('./pages/blog/EditorialBlogPost'));
const BlogBastaDispatch = publicPage(() => import('./pages/blog/BlogBastaDispatch'));
const BlogDigitaliseraBudtjanst = publicPage(() => import('./pages/blog/BlogDigitaliseraBudtjanst'));
const BlogBastaTransportledningssystemSmaaAkerier = publicPage(() => import('./pages/blog/BlogBastaTransportledningssystemSmaaAkerier'));
const BlogDispatchAppForare = publicPage(() => import('./pages/blog/BlogDispatchAppForare'));
const BlogBemanningsbolag = publicPage(() => import('./pages/blog/BlogBemanningsbolag'));
const BlogTmsVsDispatch = publicPage(() => import('./pages/blog/BlogTmsVsDispatch'));
const BlogUtanBindningstid = publicPage(() => import('./pages/blog/BlogUtanBindningstid'));
const BlogDigitaltKororder = publicPage(() => import('./pages/blog/BlogDigitaltKororder'));
const BlogBytaDispatch = publicPage(() => import('./pages/blog/BlogBytaDispatch'));
const ContaineruthyrningPage = publicPage(() => import('./pages/ContaineruthyrningPage'));
const FraktsedelMallPage = publicPage(() => import('./pages/FraktsedelMallPage'));
const FoljesedelMallPage = publicPage(() => import('./pages/FoljesedelMallPage'));

/** The build writes these pages to HTML. scripts/generate-static-pages.mjs holds the same addresses. */
export const publicPages = [
  { path: '/transportledningssystem', ...TransportledningssystemPage },
  { path: '/tidrapportering-transport', ...TidrapporteringTransportPage },
  { path: '/vad-kostar-transportledningssystem', ...VadKostarTransportledningssystemPage },
  { path: '/coredination-alternativ', ...CoredinationAlternativPage },
  { path: '/opter-alternativ', ...KonkurrentAlternativPage },
  { path: '/workify-alternativ', ...KonkurrentAlternativPage },
  { path: '/hogia-transport-alternativ', ...BuyerComparisonPage },
  { path: '/pindeliver-alternativ', ...BuyerComparisonPage },
  { path: '/alystra-alternativ', ...BuyerComparisonPage },
  { path: '/tjanster', ...TjansterPage },
  { path: '/fortnox', ...FortnoxPage },
  { path: '/kontakt', ...ContactPage },
  { path: '/om-oss', ...AboutPage },
  { path: '/privacy', ...PrivacyPage },
  { path: '/villkor', ...TermsPage },
  { path: '/personuppgiftsbitradesavtal', ...DpaPage },
  { path: '/budtjanst-app', ...BudtjanstAppPage },
  { path: '/akeri-system', ...AkeriSystemPage },
  { path: '/program-containeruthyrning', ...ContaineruthyrningPage },
  { path: '/transportplanering', ...TransportplaneringPage },
  { path: '/digital-foljesedel', ...DigitalFoljesedelPage },
  { path: '/kororder-app', ...KororderAppPage },
  { path: '/transportbemanning', ...TransportbemanningPage },
  { path: '/dispatch-system', ...DispatchSystemPage },
  { path: '/ads/budtjanst', ...AdsBudtjanstPage },
  { path: '/ads/akeri', ...AdsAkeriPage },
  { path: '/ads/transport', ...AdsTransportPage },
  { path: '/ads/flotta', ...AdsFlottaPage },
  { path: '/blogg', ...BlogIndex },
  { path: '/blogg/:slug', ...EditorialBlogPost },
  { path: '/blogg/basta-dispatchsystemet-for-akeri-2026', ...BlogBastaDispatch },
  { path: '/blogg/hur-digitaliserar-man-sin-budtjanst', ...BlogDigitaliseraBudtjanst },
  { path: '/blogg/basta-transportledningssystemet-for-sma-akerier-2026', ...BlogBastaTransportledningssystemSmaaAkerier },
  { path: '/blogg/dispatch-app-forare-transport', ...BlogDispatchAppForare },
  { path: '/blogg/bemanningsbolag-transport-system', ...BlogBemanningsbolag },
  { path: '/blogg/skillnad-tms-dispatch-system', ...BlogTmsVsDispatch },
  { path: '/blogg/transportapp-utan-bindningstid', ...BlogUtanBindningstid },
  { path: '/blogg/digitalt-korordrersystem-fordelar', ...BlogDigitaltKororder },
  { path: '/blogg/byta-dispatchsystem-guide', ...BlogBytaDispatch },
  { path: '/fraktsedel-mall', ...FraktsedelMallPage },
  { path: '/foljesedel-mall', ...FoljesedelMallPage },
];

/** Loads the code for the page in the address bar before React replaces the prerendered HTML. */
export async function preloadPublicPage(pathname: string) {
  // An exact address wins over /blogg/:slug.
  const page = publicPages.find(({ path }) => matchPath(path, pathname) && !path.includes(':'))
    ?? publicPages.find(({ path }) => matchPath(path, pathname));
  await page?.loadPage();
}
