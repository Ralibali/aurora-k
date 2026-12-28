import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { PriceModelExample } from './PriceModelExample';

afterEach(cleanup);

it('compares the first year both ways and never hides a cheaper quote', () => {
  render(<PriceModelExample />);
  const result = screen.getByRole('status');
  expect(result).toHaveTextContent(/14 400 kr.*8 888 kr.*Aurora kostar 5 512 kr mindre/);
  fireEvent.change(screen.getByLabelText('Antal användare'), { target: { value: '2' } });
  expect(result).toHaveTextContent(/4 800 kr.*Offerten kostar 4 088 kr mindre/);
  fireEvent.change(screen.getByLabelText('Startavgift i offerten'), { target: { value: '4088' } });
  expect(result).toHaveTextContent('Kostnaden är densamma.');
});

it.each(['', '0', '-1', '2.5'])('asks for a valid number of users when given "%s"', value => {
  render(<PriceModelExample />);
  fireEvent.change(screen.getByLabelText('Antal användare'), { target: { value } });
  expect(screen.getByRole('status')).toHaveTextContent('Fyll i minst en användare');
});
