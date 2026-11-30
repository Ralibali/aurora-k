import React from 'react';

/** Shared by the live page and its first HTML paint. No browser-only dependencies. */
export function HomeHero({ lang = 'sv', onBookDemo }: { lang?: 'sv' | 'en'; onBookDemo: () => void }) {
  const copy = (sv: string, en: string) => lang === 'en' ? en : sv;
  const demoLabel = <>{copy('Boka en demo på 15 minuter', 'Book a 15-minute demo')} <span aria-hidden="true">↗</span></>;
  return (
        <section className="home-hero" aria-labelledby="home-title">
          <picture>
            <source media="(max-width: 639px)" srcSet="/images/home/hero-van-640.avif 640w, /images/home/hero-van-960.avif 960w" sizes="100vw" />
            <img className="home-hero-image" src="/images/home/hero-dawn-1600.avif" srcSet="/images/home/hero-dawn-640.avif 640w, /images/home/hero-dawn-960.avif 960w, /images/home/hero-dawn-1600.avif 1600w, /images/home/hero-dawn-1920.avif 1920w" sizes="100vw" width="1368" height="1824" alt={copy('Transportfordon på en depå i gryningen', 'Transport vehicles at a depot at dawn')} {...{ fetchpriority: 'high' }} />
          </picture>
          <div className="home-container home-hero-content">
            <div className="home-hero-copy">
              <p className="home-eyebrow">{copy('Aurora Transport · Ordning på arbetsdagen', 'Aurora Transport · Your working day, in order')}</p>
              <h1 id="home-title">{copy('Transportledningssystem för små åkerier', 'Transport management for small Swedish hauliers')}</h1>
              <p className="home-hero-intro">{copy('Aurora Transport är ett transportledningssystem för små svenska åkerier. Samla körorder, tidrapportering och fakturaunderlag på ett ställe och slipp leta efter ändringar i Excel och WhatsApp.', 'Aurora Transport brings jobs, drivers’ time reports and invoice records together for small Swedish hauliers. Keep track of changes without searching Excel and WhatsApp.')}</p>
              {import.meta.env.SSR ? (
                <a className="home-button home-button-light" href={lang === 'en' ? 'mailto:info@auroramedia.se?subject=Aurora%20Transport%20demo' : '/boka-demo'}>{demoLabel}</a>
              ) : (
                <button type="button" className="home-button home-button-light" onClick={onBookDemo}>{demoLabel}</button>
              )}
            </div>
          </div>
        </section>
  );
}
