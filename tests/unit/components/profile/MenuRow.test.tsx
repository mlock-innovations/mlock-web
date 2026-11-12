import { fireEvent, render, screen } from '@testing-library/react';
import { Phone } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { MenuRow } from '@/components/profile/MenuRow';

function row(props: Partial<React.ComponentProps<typeof MenuRow>>) {
  return <MenuRow icon={Phone} iconBg="#fff" iconColor="#000" label="Call Us" {...props} />;
}

describe('MenuRow', () => {
  it('shows the label and the subtitle', () => {
    render(row({ subtitle: '+91 12345', onClick: vi.fn() }));
    expect(screen.getByText('Call Us')).toBeTruthy();
    expect(screen.getByText('+91 12345')).toBeTruthy();
  });

  it('goes to a page of our own with a normal link', () => {
    render(row({ href: '/wallet' }));
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/wallet');
    expect(link.getAttribute('target')).toBeNull();
  });

  it('opens phone and email links directly, in the same tab', () => {
    const { rerender } = render(row({ href: 'tel:+911234567890' }));
    expect(screen.getByRole('link').getAttribute('href')).toBe('tel:+911234567890');
    expect(screen.getByRole('link').getAttribute('target')).toBeNull();
    rerender(row({ href: 'mailto:help@mlock.in' }));
    expect(screen.getByRole('link').getAttribute('href')).toBe('mailto:help@mlock.in');
  });

  it.each(['https://mlock.in/policy', 'http://mlock.in/terms'])('opens the outside address %s in a new tab that cannot reach back', (href) => {
    render(row({ href }));
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe(href);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('acts as a button when it has an action and no link', () => {
    const onClick = vi.fn();
    render(row({ onClick }));
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows an arrow only when it can be pressed', () => {
    const { container, rerender } = render(row({ onClick: vi.fn() }));
    expect(container.querySelectorAll('svg')).toHaveLength(2);
    rerender(row({}));
    expect(container.querySelectorAll('svg')).toHaveLength(1);
  });

  it('draws a line under the row, unless it is the last one', () => {
    const { rerender } = render(row({ onClick: vi.fn() }));
    expect(screen.getByRole('button').style.borderBottomStyle).toBe('solid');
    rerender(row({ onClick: vi.fn(), hideBorder: true }));
    expect(screen.getByRole('button').style.borderBottomStyle).toBe('none');
  });
});
