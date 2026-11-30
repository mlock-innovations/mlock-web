import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FlatRow } from '@/components/flat/FlatRow';

afterEach(cleanup);

describe('FlatRow', () => {
  it('shows the label and the value', () => {
    render(<FlatRow label="Locker" value="A-12" />);
    expect(screen.getByText('Locker')).toBeTruthy();
    expect(screen.getByText('A-12')).toBeTruthy();
  });

  it('uses dark text for the value and grey text for the label by default', () => {
    render(<FlatRow label="Locker" value="A-12" />);
    expect(screen.getByText('A-12').className).toContain('text-slate-900');
    expect(screen.getByText('Locker').className).toContain('text-slate-500');
  });

  it('shows the value in amber when highlighted', () => {
    render(<FlatRow label="Overtime" value="30 min" highlight />);
    const value = screen.getByText('30 min');
    expect(value.className).toContain('text-amber-600');
    expect(value.className).not.toContain('text-slate-900');
  });

  it('lets an explicit value colour win over the highlight', () => {
    render(<FlatRow label="Status" value="Paid" highlight valueColor="#16a34a" />);
    const reference = document.createElement('span');
    reference.style.color = '#16a34a';
    expect(screen.getByText('Paid').style.color).toBe(reference.style.color);
  });
});
