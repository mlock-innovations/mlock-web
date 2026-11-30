import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SectionBand } from '@/components/flat/SectionBand';

afterEach(cleanup);

describe('SectionBand', () => {
  it('is a 10px light-grey strip that screen readers skip', () => {
    const { container } = render(<SectionBand />);
    const band = container.firstElementChild;
    expect(band?.getAttribute('aria-hidden')).toBe('true');
    expect(band?.className).toContain('h-[10px]');
    expect(band?.className).toContain('bg-slate-100');
  });
});
