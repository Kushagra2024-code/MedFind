import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TierBadge } from '../TierBadge';
import '../../../i18n/config';

describe('TierBadge Component', () => {
  it('renders Tier A bioequivalent badge correctly', () => {
    render(<TierBadge tier="A" showDescription={true} />);
    expect(screen.getByRole('status')).toBeDefined();
    expect(screen.getByText(/Tier A/i)).toBeDefined();
  });

  it('renders Tier B clinically similar badge with warning', () => {
    render(<TierBadge tier="B" showDescription={true} />);
    expect(screen.getByRole('status')).toBeDefined();
    expect(screen.getByText(/Tier B/i)).toBeDefined();
  });

  it('deliberately DOES NOT render Tier C (Hard Safety Rule)', () => {
    const { container } = render(<TierBadge tier="C" />);
    // Tier C must NEVER be rendered to citizens
    expect(container.firstChild).toBeNull();
  });
});
