import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeader } from '@/components/layout/PageHeader';

describe('PageHeader leading slot', () => {
  it('shows the leading element before the title, in the same row', () => {
    render(<PageHeader title="Wallet" leading={<button type="button">Back</button>} />);
    const title = screen.getByRole('heading', { level: 1, name: 'Wallet' });
    const lead = screen.getByRole('button', { name: 'Back' });
    expect(lead.parentElement).toBe(title.parentElement);
    expect((lead.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING) === 0).toBe(false);
  });

  it('adds nothing before the title when there is no leading element', () => {
    render(<PageHeader title="Wallet" />);
    const title = screen.getByRole('heading', { level: 1, name: 'Wallet' });
    expect(title.previousElementSibling).toBeNull();
  });

  it('keeps the same title style with a leading element', () => {
    render(<PageHeader title="Wallet" leading={<span />} />);
    const title = screen.getByRole('heading', { level: 1, name: 'Wallet' });
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
  });
});
