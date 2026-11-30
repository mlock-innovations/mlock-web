import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Spinner } from '@/components/feedback/Spinner';

afterEach(cleanup);

describe('Spinner', () => {
  it('announces itself as a status when it has a label', () => {
    render(<Spinner label="Loading..." />);
    expect(screen.getByRole('status', { name: 'Loading...' })).toBeTruthy();
  });

  it('is hidden from screen readers when it has no label', () => {
    const { container } = render(<Spinner />);
    const spinner = container.firstElementChild;
    expect(spinner?.getAttribute('aria-hidden')).toBe('true');
    expect(spinner?.getAttribute('role')).toBeNull();
    expect(spinner?.className).toContain('animate-spin');
  });
});
