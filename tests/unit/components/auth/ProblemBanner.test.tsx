import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProblemBanner } from '@/components/auth/ProblemBanner';

describe('ProblemBanner', () => {
  it('shows the message and announces it as an alert', () => {
    render(<ProblemBanner message="That code is not correct. Check it and try again." />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('That code is not correct. Check it and try again.');
  });

  it('renders nothing when there is no message', () => {
    render(<ProblemBanner message={null} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
