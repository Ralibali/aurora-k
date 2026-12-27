import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ShiftExample } from './ShiftExample';
it('updates the report row and removes the date rollover for daytime shifts', () => {
  render(<ShiftExample />);
  const result = screen.getByRole('status');
  expect(result).toHaveTextContent('22:00–02:00 nästa dag');
  fireEvent.change(screen.getByLabelText('Start'), { target: { value: '01:00' } });
  expect(result).toHaveTextContent('01:00–02:00');
  expect(result).toHaveTextContent('30 min rast');
  expect(result).not.toHaveTextContent('nästa dag');
  expect(result).toHaveTextContent('0,50 h');
});
