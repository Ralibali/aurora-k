import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DriverViewPreview } from './DriverViewPreview';

afterEach(cleanup);

it('lets admins inspect examples without mounting driver actions or navigating away', () => {
  render(<DriverViewPreview />);
  fireEvent.click(screen.getByRole('button', { name: 'Visa som förare' }));
  const preview = within(screen.getByRole('dialog', { name: 'Förarvyn i mobilen' }));
  expect(preview.getByText(/exempeldata.*administratör/)).toBeVisible();
  for (const [tab, file] of [['Uppdrag', 'uppdrag'], ['Körning', 'starta-korning'], ['Tidrapport', 'tidrapport']]) {
    fireEvent.mouseDown(preview.getByRole('tab', { name: tab }));
    expect(preview.getByRole('img')).toHaveAttribute('src', `/images/tidrapport/${file}.webp`);
    expect(preview.queryByRole('link')).toBeNull();
    expect(preview.getAllByRole('button')).toEqual([preview.getByRole('button', { name: 'Stäng' })]);
  }
  fireEvent.click(preview.getByRole('button', { name: 'Stäng' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});
