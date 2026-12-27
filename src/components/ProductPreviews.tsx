import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { invoiceGuide } from '@/content/buyer-comparisons';

type Language = 'sv' | 'en';
/** Each step of a job has one colour, in every picture and in the workspace. */
export type Stage = 'ask' | 'plan' | 'drive' | 'bill';
const label = (lang: Language, sv: string, en: string) => lang === 'en' ? en : sv;

export function StageName({ stage, children }: { stage: Stage; children: ReactNode }) {
  return <span className={`stage-name tone-${stage}`}>{children}</span>;
}

// The day from 06 to 18. A bead is half an hour.
const FIRST_HOUR = 6;
const BEADS = 24;
const NOW = 9;
type Run = { from: number; to: number; stage: Stage };
type Row = { name: [string, string]; note: [string, string]; runs: Run[] };
const DAY: Row[] = [
  { name: ['Erik', 'Erik'], note: ['Motala till Linköping', 'Motala to Linköping'], runs: [{ from: 0, to: 2, stage: 'bill' }, { from: 4, to: 6, stage: 'bill' }, { from: 8, to: 12, stage: 'drive' }, { from: 15, to: 19, stage: 'plan' }] },
  { name: ['Maria', 'Maria'], note: ['Distribution, 3 stopp', 'Distribution, 3 stops'], runs: [{ from: 1, to: 5, stage: 'bill' }, { from: 7, to: 11, stage: 'drive' }, { from: 13, to: 17, stage: 'plan' }] },
  { name: ['Johan', 'Johan'], note: ['Nästa körning 11:00', 'Next job 11:00'], runs: [{ from: 0, to: 3, stage: 'bill' }, { from: 5, to: 8, stage: 'bill' }, { from: 10, to: 13, stage: 'plan' }, { from: 16, to: 20, stage: 'plan' }] },
  { name: ['Utan förare', 'No driver'], note: ['Mjölby till Motala', 'Mjölby to Motala'], runs: [{ from: 12, to: 15, stage: 'ask' }] },
];
const runs = DAY.flatMap(row => row.runs);
const count = (stage: Stage) => runs.filter(run => run.stage === stage).length;

function BeadString({ runs: rowRuns }: { runs: Run[] }) {
  return <div className="bead-string">{Array.from({ length: BEADS }, (_, i) => {
    const run = rowRuns.find(item => i >= item.from && i <= item.to);
    const ahead = run?.stage === 'drive' && i > NOW;
    return <i key={i} className={run ? `bead tone-${run.stage}${ahead ? ' ahead' : ''}` : 'bead-empty'} style={run ? { '--wait': `${i * 22}ms` } as CSSProperties : undefined} />;
  })}</div>;
}

export function HomeProductPreview({ lang = 'sv' }: { lang?: Language }) {
  const legend: [Stage, string][] = [
    ['ask', label(lang, 'Utan förare', 'No driver')],
    ['plan', label(lang, 'Planerade', 'Planned')],
    ['drive', label(lang, 'På väg', 'On the road')],
    ['bill', label(lang, 'Klara', 'Done')],
  ];
  return <figure className="day">
    <div className="day-board" role="img" aria-label={label(lang, `Illustration av dagens körplan klockan 10.30. ${count('bill')} av ${runs.length} körningar är klara, ${count('drive')} är på väg, ${count('plan')} är planerade och ${count('ask')} saknar förare.`, `Illustration of the day plan at 10:30. ${count('bill')} of ${runs.length} jobs are done, ${count('drive')} are on the road, ${count('plan')} are planned and ${count('ask')} has no driver.`)}>
      <div className="day-inner" aria-hidden="true">
        <div className="day-head">
          <div><p className="day-title">{label(lang, 'Dagens körplan', 'Today’s plan')}</p><p className="day-count"><b className="dots">{count('bill')}</b><span>{label(lang, `av ${runs.length} körningar klara`, `of ${runs.length} jobs done`)}</span></p></div>
          <ul className="day-legend">{legend.map(([stage, name]) => <li key={stage}><StageName stage={stage}>{name}</StageName><b>{count(stage)}</b></li>)}</ul>
        </div>
        <div className="day-rows">
          <div className="day-hours"><span /><div>{[6, 9, 12, 15].map(hour => <span key={hour} className={hour === 9 ? 'near-now' : undefined} style={{ left: `${(hour - FIRST_HOUR) * 2 / BEADS * 100}%` }}>{String(hour).padStart(2, '0')}</span>)}</div></div>
          {DAY.map(row => <div className="day-row" key={row.name[0]}><p><b>{row.name[lang === 'en' ? 1 : 0]}</b><span>{row.note[lang === 'en' ? 1 : 0]}</span></p><BeadString runs={row.runs} /></div>)}
          <div className="day-now"><div><i style={{ left: `${(NOW + .5) / BEADS * 100}%` }}><span>10:30</span></i></div></div>
        </div>
      </div>
    </div>
    <figcaption>{label(lang, 'Illustration med exempeluppdrag. Varje pärla är en halvtimme.', 'Illustration with sample jobs. Each bead is half an hour.')}</figcaption>
  </figure>;
}

export function BookingProductPreview({ lang = 'sv' }: { lang?: Language }) {
  const weekdays = lang === 'sv' ? ['M', 'T', 'O', 'T', 'F', 'L', 'S'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return <figure className="picture"><div className="panel" role="img" aria-label={label(lang, 'Illustration av en bokningsförfrågan med önskad dag, hämtning och leverans.', 'Illustration of a booking request with date, pickup and delivery.')}><div aria-hidden="true">
    <div className="panel-head"><p>{label(lang, 'Ny transportförfrågan', 'New transport request')}</p><StageName stage="ask">{label(lang, 'Väntar på svar', 'Awaiting reply')}</StageName></div>
    <div className="request">
      <div className="request-month"><p>December</p><div className="month">{weekdays.map((day, i) => <span className="weekday" key={i}>{day}</span>)}<span />{Array.from({ length: 31 }, (_, i) => <span key={i} className={i === 8 ? 'picked' : undefined}>{i + 1}</span>)}</div></div>
      <div className="request-sum">
        <p className="request-time"><b className="dots">09:00</b><span>{label(lang, 'onsdag 9 december', 'Wednesday 9 December')}</span></p>
        <ul className="stops"><li><MapPin size={17} /><span>{label(lang, 'Hämtning', 'Pickup')}<b>Linköping</b></span></li><li><MapPin size={17} /><span>{label(lang, 'Leverans', 'Delivery')}<b>Norrköping</b></span></li></ul>
      </div>
    </div>
    <p className="panel-note">{label(lang, 'Kontoret granskar förfrågan innan den blir ett uppdrag.', 'The office reviews the request before it becomes a job.')}</p>
  </div></div><figcaption>{label(lang, 'Illustration av bokningsflödet med exempeldata.', 'Illustration of the booking flow with sample data.')}</figcaption></figure>;
}

/** Draws a route as beads along straight legs. Stops are the larger beads. */
const POINTS = [[70, 300], [200, 236], [318, 262], [430, 150], [560, 96]] as const;
const REACHED = 2;
const route = POINTS.slice(1).flatMap(([x, y], leg) => {
  const [fromX, fromY] = POINTS[leg];
  const steps = Math.round(Math.hypot(x - fromX, y - fromY) / 17);
  return Array.from({ length: steps - 1 }, (_, i) => ({ x: fromX + (x - fromX) * (i + 1) / steps, y: fromY + (y - fromY) * (i + 1) / steps, leg }));
});
function RouteBeads() {
  return <svg className="route-map" viewBox="0 0 640 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="route-bead" cx=".36" cy=".3" r=".85" className="tone-drive"><stop offset="0" className="shine" /><stop offset=".42" className="body" /><stop offset="1" className="edge" /></radialGradient><radialGradient id="route-plan" cx=".36" cy=".3" r=".85" className="tone-plan"><stop offset="0" className="shine" /><stop offset=".42" className="body" /><stop offset="1" className="edge" /></radialGradient></defs>
    <g className="route-roads"><path d="M-20 340 L240 210 L660 250" /><path d="M120 -20 L330 270 L420 400" /><path d="M300 400 L440 140 L600 -20" /></g>
    {route.map((bead, i) => <circle key={i} cx={bead.x} cy={bead.y} r="5" fill={bead.leg < REACHED ? 'url(#route-bead)' : 'url(#route-plan)'} opacity={bead.leg < REACHED ? 1 : .55} />)}
    {POINTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="12" fill={i <= REACHED ? 'url(#route-bead)' : 'url(#route-plan)'} />)}
  </svg>;
}

const STOPS: [string, string, string, string][] = [['08:15', 'Linköping', 'Hämtat', 'Collected'], ['09:00', 'Ljungsbro', 'Levererat', 'Delivered'], ['10:00', 'Motala', 'Nästa stopp', 'Next stop']];

export function DispatchProductPreview({ lang = 'sv' }: { lang?: Language }) {
  return <figure className="picture"><div className="panel" role="img" aria-label={label(lang, 'Illustration av en transportöversikt med fordon och uppdrag på en karta.', 'An illustrative transport overview with vehicles and assignments on a map.')}><div aria-hidden="true">
    <div className="panel-head"><p>{label(lang, 'Fordon på väg', 'Vehicles on the road')}</p><StageName stage="drive">{label(lang, 'Bil 02', 'Vehicle 02')}</StageName></div>
    <RouteBeads />
    <p className="panel-note">{label(lang, 'Samma körorder på kontoret och i mobilen.', 'The same job order in the office and on the phone.')}</p>
  </div></div><figcaption>{label(lang, 'Illustration. Positioner kräver att föraren har aktiverat platsdelning.', 'Illustration. Locations require the driver to enable location sharing.')}</figcaption></figure>;
}

export function RouteProductPreview({ lang = 'sv' }: { lang?: Language }) {
  return <figure className="picture"><div className="panel" role="img" aria-label={label(lang, 'Illustration av en körplan med ordnade stopp.', 'Illustration of a plan with ordered stops.')}><div aria-hidden="true">
    <div className="panel-head"><p>{label(lang, 'Dagens stopp', 'Today’s stops')}</p><StageName stage="drive">{label(lang, 'På väg', 'On the road')}</StageName></div>
    <RouteBeads />
    <ol className="stop-list">{STOPS.map(([time, place, sv, en]) => <li key={place}><b className="dots">{time}</b><span>{place}</span><small>{label(lang, sv, en)}</small></li>)}</ol>
  </div></div><figcaption>{label(lang, 'Illustration av planering och nästa stopp.', 'Illustration of planning and the next stop.')}</figcaption></figure>;
}

const MONTHS: [string, string, number][] = [['maj', 'May', 4], ['jun', 'Jun', 6], ['jul', 'Jul', 3], ['aug', 'Aug', 5], ['sep', 'Sep', 7], ['okt', 'Oct', 6], ['nov', 'Nov', 8]];
const REVIEW: [string, string, string][] = [['DEMO-101', 'Underskrift saknas', 'Signature missing'], ['DEMO-102', 'Pris saknas', 'Price missing'], ['DEMO-104', 'Väntetid att granska', 'Waiting time to review']];

export function FinanceProductPreview({ lang = 'sv' }: { lang?: Language }) {
  return <figure className="finance">
    <div className="finance-cards" role="img" aria-label={label(lang, 'Illustration av ekonomisk översikt med exempeldata.', 'Illustrative financial overview with sample data.')}>
      <div className="tile" aria-hidden="true"><StageName stage="bill">{label(lang, 'Klart att fakturera', 'Ready to invoice')}</StageName><p className="tile-figure"><b className="dots">12 600</b><span>kr</span></p><p className="tile-note">{label(lang, '8 körningar, exkl. moms', '8 jobs, excl. VAT')}</p></div>
      <div className="tile" aria-hidden="true"><StageName stage="ask">{label(lang, 'Att granska', 'To review')}</StageName><p className="tile-figure"><b className="dots">3</b></p><ul className="tile-rows">{REVIEW.map(([ref, sv, en]) => <li key={ref}><span>{label(lang, sv, en)}</span><b>{ref}</b></li>)}</ul></div>
      <div className="tile tile-wide" aria-hidden="true"><p className="tile-title">{label(lang, 'Fakturerat per månad', 'Invoiced per month')}</p><div className="bead-columns">{MONTHS.map(([sv, en, value]) => <div key={sv}><div>{Array.from({ length: 8 }, (_, i) => <i key={i} className={i < value ? 'bead tone-bill' : 'bead-empty'} />)}</div><span>{label(lang, sv, en)}</span></div>)}</div></div>
    </div>
    <figcaption>{label(lang, 'Exempeldata. Tid, pris och tillägg följer med från körningen.', 'Sample data. Time, price and extras follow from the job.')} <Link to={lang === 'sv' ? invoiceGuide : '/en/book'} className="marketing-text-link">{label(lang, 'Se hur det fungerar', 'Book a demo')}</Link></figcaption>
  </figure>;
}
