import '@/lib/i18n';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DetailHero } from '@/components/booking-screen/DetailHero';
import { statusLook } from '@/lib/bookings/detail-facts';

const look = statusLook('completed');

function renderHero(dateText: string | null) {
  return render(<DetailHero look={look} label="Completed" reference="INV-1" dateText={dateText} />);
}

afterEach(() => {
  cleanup();
});

describe('DetailHero', () => {
  it('puts the date 10px under the reference: an 8px gap plus a 2px margin, as on the phone', () => {
    renderHero('05 Nov 2026');
    const date = screen.getByText('05 Nov 2026');
    expect(date.classList.contains('mt-0.5')).toBe(true);
    expect(date.classList.contains('-mt-1')).toBe(false);
  });

  it('shows no date line when the date is not known', () => {
    const { container } = renderHero(null);
    expect(screen.queryByText('05 Nov 2026')).toBeNull();
    expect(container.querySelectorAll('p')).toHaveLength(2);
  });

  it('is a centred column with 20px sides, 22px top and bottom and an 8px gap', () => {
    const { container } = renderHero('05 Nov 2026');
    const root = container.firstElementChild as HTMLElement;
    for (const name of ['flex', 'flex-col', 'items-center', 'gap-2', 'px-5', 'py-[22px]']) {
      expect(root.classList.contains(name)).toBe(true);
    }
  });

  it('draws a 60px round icon circle with 4px under it', () => {
    const { container } = renderHero('05 Nov 2026');
    const circle = container.querySelector('span') as HTMLElement;
    for (const name of ['size-[60px]', 'rounded-full', 'mb-1', 'flex', 'items-center', 'justify-center']) {
      expect(circle.classList.contains(name)).toBe(true);
    }
  });

  it('styles the label, the reference and the date like the phone', () => {
    renderHero('05 Nov 2026');
    const label = screen.getByText('Completed');
    for (const name of ['text-lg', 'font-bold', 'tracking-[-0.5px]']) {
      expect(label.classList.contains(name)).toBe(true);
    }
    const probe = document.createElement('p');
    probe.style.color = look.color;
    expect(label.style.color).toBe(probe.style.color);
    const reference = screen.getByText('INV-1');
    for (const name of ['text-[13px]', 'font-semibold', 'tracking-[0.5px]', 'text-slate-500']) {
      expect(reference.classList.contains(name)).toBe(true);
    }
    const date = screen.getByText('05 Nov 2026');
    for (const name of ['text-xs', 'text-slate-400']) {
      expect(date.classList.contains(name)).toBe(true);
    }
  });
});
