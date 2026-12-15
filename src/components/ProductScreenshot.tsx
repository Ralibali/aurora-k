const shots = {
  calendar: {
    src: '/images/produkt/calendar.webp',
    alt: 'Veckokalender med förare på raderna och tilldelade körningar för varje dag.',
    caption: 'I kalendern ser trafikledaren både lediga förare och uppdrag som saknar förare.',
  },
  invoice: {
    src: '/images/produkt/invoice-basis.webp',
    alt: 'Fakturaunderlag med en körning som behöver granskas eftersom en underskrift saknas.',
    caption: 'När underskriften saknas hamnar uppdraget under Att granska.',
  },
  driver: {
    src: '/images/tidrapport/starta-korning.webp',
    alt: 'Öppet uppdrag med adresser och knappen Starta körning i förarens mobil.',
    caption: 'Föraren öppnar sin körorder och registrerar starten på uppdraget.',
  },
  hours: {
    src: '/images/tidrapport/tidrapport.webp',
    alt: 'Förarens tidrapport med timmar per körning och en summering för perioden.',
    caption: 'I tidrapporten kan föraren gå igenom varje avslutad körning.',
  },
} as const;

function guideScreenshot(slug: string): keyof typeof shots {
  if (/faktur|pris|kostar|ekonomi/.test(slug)) return 'invoice';
  if (/tidrapport|arbetstid|vantetid|midnatt|bemanning/.test(slug)) return 'hours';
  if (/forare|kororder|korord|foljesedel|etikett|leveransbevis|chauffor/.test(slug)) return 'driver';
  return 'calendar';
}

export function ProductScreenshot({ view, embedded = false }: { view: keyof typeof shots; embedded?: boolean }) {
  const shot = shots[view];
  const mobile = view === 'driver' || view === 'hours';
  return (
    <figure className={embedded ? 'product-figure' : 'mx-auto my-10 w-full max-w-5xl px-5'}>
      <a href={shot.src} target="_blank" rel="noopener noreferrer" aria-label={shot.alt + ' Öppna i full storlek i ny flik.'}>
        <img src={shot.src} width={mobile ? 780 : 1360} height={mobile ? 1520 : 880}
          loading="lazy" decoding="async" alt={shot.alt}
          className={'mx-auto block h-auto w-full rounded-2xl border shadow-sm ' + (mobile ? 'max-w-[265px]' : '')} />
      </a>
      <figcaption className="mt-3 text-center text-sm leading-6 text-muted-foreground">
        {shot.caption} Skärmbild med exempeldata.
      </figcaption>
    </figure>
  );
}

export function GuideScreenshot({ slug }: { slug: string }) {
  return <ProductScreenshot view={guideScreenshot(slug)} />;
}
