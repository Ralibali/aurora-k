import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { expect, it } from 'vitest';
import { aurora, comparisons } from '@/content/buyer-comparisons';
import { TransportSystemTable } from './TransportSystemTable';

it.each(comparisons)('visar villkoren för Fortnox på Auroras rad i jämförelsen med $name även utan JavaScript', (other) => {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(
    <StaticRouter location={other.path}>
      <TransportSystemTable systems={[other, aurora]} />
    </StaticRouter>,
  );

  const [otherRow, auroraRow] = root.querySelectorAll('tbody tr');
  expect(otherRow.querySelector('a[href="/fortnox"]')).toBeNull();
  const cell = auroraRow.querySelector('td:last-child');
  expect(cell).toHaveTextContent(/CSV-export/);
  expect(cell).toHaveTextContent(/Fakturautkast i Fortnox kräver konfiguration/);
  expect(cell).toHaveTextContent(/tillgänglig för ert företag/);
  expect(cell?.querySelector('a[href="/fortnox"]')).toHaveTextContent(/Fortnox/);
});
