import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShiftExample } from './ShiftExample';

describe('ShiftExample', () => {
  it('converts only the net minutes after the break for an overnight shift', () => {
    render(<ShiftExample />);
    const result = screen.getByRole('status');
    expect(result).toHaveTextContent('4 h 0 min mellan start och slut · 3 h 30 min efter rast');
    expect(result).toHaveTextContent('3,50 h');
    fireEvent.change(screen.getByLabelText('Rast (min)'), { target: { value: '20' } });
    expect(result).toHaveTextContent('3 h 40 min efter rast');
    expect(result).toHaveTextContent('3,67 h');
  });

  it('clears the result on invalid breaks and recalculates for daytime shifts', () => {
    render(<ShiftExample />);
    fireEvent.change(screen.getByLabelText('Start'), { target: { value: '01:45' } });
    const result = screen.getByRole('status');
    expect(result).toHaveTextContent('Ange två olika klockslag');
    expect(result).not.toHaveTextContent('decimaltimmar');
    fireEvent.change(screen.getByLabelText('Rast (min)'), { target: { value: '0' } });
    expect(result).toHaveTextContent('0,25 h');
  });
});
