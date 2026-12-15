import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SwedishDateInput } from './swedish-date-input';

function ControlledInput({ type, initial = '' }: { type: 'date' | 'time' | 'datetime-local'; initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <form>
      <SwedishDateInput type={type} value={value} onValueChange={setValue} aria-label="Planerad tid" />
      <output>{value}</output>
    </form>
  );
}

describe('Swedish date and 24-hour time fields', () => {
  it('supports numeric keyboards and returns the expected ISO value', () => {
    render(<ControlledInput type="datetime-local" />);
    const field = screen.getByRole<HTMLInputElement>('textbox');
    for (const digit of '202612030930') fireEvent.change(field, { target: { value: field.value + digit } });
    expect(field).toHaveValue('2026-12-03 09:30');
    expect(field).toBeValid();
    expect(screen.getByRole('status')).toHaveTextContent('2026-12-03T09:30');
  });

  it.each([
    ['date', '202609-12-15'],
    ['date', '2026-02-29'],
    ['date', '12/15/2026'],
    ['time', '24:00'],
    ['time', '8:00 PM'],
    ['datetime-local', '2026-12-03 09:60'],
  ] as const)('rejects invalid %s input %s, including in an optional field', (type, text) => {
    render(<ControlledInput type={type} />);
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: text } });
    expect(field).toBeInvalid();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    fireEvent.change(field, { target: { value: '' } });
    expect(field).toBeValid();
  });

  it('does not silently keep an earlier value when editing a valid date', () => {
    render(<ControlledInput type="datetime-local" initial="2026-12-03T18:45" />);
    const field = screen.getByRole('textbox');
    expect(field).toHaveValue('2026-12-03 18:45');
    fireEvent.change(field, { target: { value: '2026-12-03 18:4' } });
    expect(field).toHaveValue('2026-12-03 18:4');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(field).toBeInvalid();
  });
});
