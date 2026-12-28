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
  containers: {
    src: '/images/produkt/containrar.webp',
    alt: 'Lista över containrar med nummer, status, plats, kund och antal dagar på plats.',
    caption: 'Kontoret ser var varje container står och hur länge den har stått där.',
  },
  container: {
    src: '/images/produkt/container-forare.webp',
    alt: 'En container i förarens mobil med plats, kund, projektnummer och knappen Hämta.',
    caption: 'Föraren skannar etiketten och väljer vad som har hänt.',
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
  const mobile = view === 'driver' || view === 'hours' || view === 'container';
  return (
    <figure className={embedded ? 'picture' : 'picture mx-auto my-10 w-full max-w-5xl'}>
      <a href={shot.src} target="_blank" rel="noopener noreferrer" aria-label={shot.alt + ' Öppna i full storlek i ny flik.'}>
        <img src={shot.src} width={mobile ? 780 : 1360} height={mobile ? 1520 : 880}
          loading="lazy" decoding="async" alt={shot.alt}
          className={'picture-shot' + (mobile ? ' picture-phone' : '')} />
      </a>
      <figcaption>
        {shot.caption} Skärmbild med exempeldata.
      </figcaption>
    </figure>
  );
}

export function GuideScreenshot({ slug }: { slug: string }) {
  return <ProductScreenshot view={guideScreenshot(slug)} />;
}
