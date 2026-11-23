import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PriceCell, formatPaiseToRupees } from '../PriceCell';

describe('PriceCell Component', () => {
  it('correctly converts 3350 paise to ₹33.50', () => {
    render(<PriceCell paise={3350} />);
    const el = screen.getByLabelText(/33 rupees and 50 paise/i);
    expect(el).toBeDefined();
    expect(el.textContent).toContain('33.50');
  });

  it('correctly converts 650 paise to ₹6.50', () => {
    render(<PriceCell paise={650} />);
    const el = screen.getByLabelText(/6 rupees and 50 paise/i);
    expect(el).toBeDefined();
    expect(el.textContent).toContain('6.50');
  });

  it('correctly formats pure paise helper function', () => {
    expect(formatPaiseToRupees(10000)).toContain('100.00');
    expect(formatPaiseToRupees(20450)).toContain('204.50');
  });
});
