import { cleanup, render, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ComponentType } from 'react';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import About from './AboutPage';
import Akeri from './AkeriSystemPage';
import Bud from './BudtjanstAppPage';
import BuyerComparison from './BuyerComparisonPage';
import Containrar from './ContaineruthyrningPage';
import Coredination from './CoredinationAlternativPage';
import Dispatch from './DispatchSystemPage';
import Foljesedel from './DigitalFoljesedelPage';
import Kororder from './KororderAppPage';
import Services from './TjansterPage';
import Staffing from './TransportbemanningPage';
import Tms from './TransportledningssystemPage';
import Planning from './TransportplaneringPage';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/components/LeadFormModal', () => ({ LeadFormModal: () => null }));

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function page(Page: ComponentType, path = '/') {
  const view = render(<MemoryRouter initialEntries={[path]}><Page /></MemoryRouter>);
  return view.getByRole('main');
}

describe('public marketing promises', () => {
  it.each([Akeri, Bud, Containrar, Dispatch, Foljesedel, Planning, Staffing, Tms, Services, Coredination])(
    '%s includes both fees and a card-free trial in the first section',
    Page => {
      const main = page(Page);
      const hero = main.querySelector('section');
      expect(hero).toHaveTextContent(SUBSCRIPTION_PRICE);
      expect(hero).toHaveTextContent(/14 dagar utan betalkort/);
      expect(main).not.toHaveTextContent(/push-?notiser|automatiskt löneunderlag|OB-tillägg automatiskt|obegränsat antal användare/i);
      expect(document.title.length).toBeLessThanOrEqual(60);
    },
  );

  it.each([Akeri, Bud, Dispatch, Services, Coredination, Tms])(
    '%s takes signup directly to registration and includes all FAQ answers without expanding panels',
    Page => {
      const main = page(Page);
      expect(within(main).getByRole('link', { name: 'Skapa ditt konto nu' })).toHaveAttribute('href', '/register');
      expect(main.querySelector('a[href="/kontakt"]')).toBeNull();
      const schemas = [...main.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent!));
      expect(schemas.map(schema => schema['@type'])).toEqual(['FAQPage']);
      const items = schemas[0].mainEntity;
      const details = [...main.querySelectorAll('details')];
      expect(details.length).toBeGreaterThan(0);
      expect(items.map((item: { name: string; acceptedAnswer: { text: string } }) => [item.name, item.acceptedAnswer.text]))
        .toEqual(details.map(node => [node.querySelector('summary')?.textContent, node.querySelector('p')?.textContent]));
    },
  );

  it('distinguishes guided and self-service demos', () => {
    expect(within(page(Tms)).getByRole('link', { name: 'Boka genomgång' })).toHaveAttribute('href', '/boka-demo');
    cleanup();
    expect(within(page(Services)).getByRole('link', { name: 'Öppna demo' })).toHaveAttribute('href', '/demo');
  });

  it('describes the driver web app and keeps the title concise', () => {
    expect(page(Kororder)).toHaveTextContent(/mobilens webbläsare|i mobilen/i);
    expect(document.title.length).toBeLessThanOrEqual(60);
  });

  it('links to terms and the DPA without extending their guarantees', () => {
    const main = page(About);
    expect(main).toHaveTextContent(/vid betalperiodens slut/);
    expect(main).not.toHaveTextContent(/30 dagars uppsägningstid|automatisk backup|all data|komplett fakturering|obegränsade användare/i);
    expect(main.querySelector('a[href="/villkor"]')).toBeTruthy();
    expect(main.querySelector('a[href="/personuppgiftsbitradesavtal"]')).toBeTruthy();
  });

  it('quotes both providers on equivalent terms and links the dated source', () => {
    const main = page(Coredination);
    const table = within(main).getByRole('table');
    expect(table).toHaveTextContent(/3 500 kr i startavgift/);
    expect(table).toHaveTextContent(/290 kr.*375 kr.*519 kr/);
    expect(within(table).getAllByText('Ingen bindningstid.')).toHaveLength(2);
    expect(table).toHaveTextContent('Ingen uppsägningstid.');
    expect(main).toHaveTextContent(/8 888 kr.*3 480 kr.*17 400 kr/);
    expect(main.querySelector('a[href="https://www.coredination.com/priser/"]')).toBeTruthy();
    expect(main.querySelector('time[datetime="2026-12-15"]')).toBeTruthy();
  });

  it.each([
    ['/pindeliver-alternativ', /2 000 kr.*500 stopp.*40 000 kr.*100 stopp/],
    ['/hogia-transport-alternativ', /från 325 kr.*offert/],
    ['/alystra-alternativ', /avvecklades Alystra den 30 juni 2026/],
  ] as const)('shows competitor conditions on %s', (route, conditions) => {
    const main = page(BuyerComparison, route);
    expect(main).toHaveTextContent(conditions);
    expect(main).toHaveTextContent(SUBSCRIPTION_PRICE);
  });
});
