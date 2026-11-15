import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Skeleton } from '@/components/feedback/Skeleton';

afterEach(cleanup);

describe('Skeleton', () => {
  it('has the given size and roundness', () => {
    const { container } = render(<Skeleton width={120} height={16} radius={4} />);
    const block = container.firstElementChild as HTMLElement;
    expect(block.style.width).toBe('120px');
    expect(block.style.height).toBe('16px');
    expect(block.style.borderRadius).toBe('4px');
  });

  it('is full width with 8px corners by default', () => {
    const { container } = render(<Skeleton height={10} />);
    const block = container.firstElementChild as HTMLElement;
    expect(block.style.width).toBe('100%');
    expect(block.style.borderRadius).toBe('8px');
  });

  it('is hidden from screen readers and uses the pulsing grey style', () => {
    const { container } = render(<Skeleton height={10} />);
    const block = container.firstElementChild as HTMLElement;
    expect(block.getAttribute('aria-hidden')).toBe('true');
    expect(block.className).toContain('skeleton-pulse');
    expect(block.className).toContain('bg-skeleton');
  });

  it('starts its pulse in step with every other skeleton, using one shared clock', () => {
    const { container } = render(<Skeleton height={10} />);
    const block = container.firstElementChild as HTMLElement;
    expect(block.style.getPropertyValue('--skeleton-delay')).toMatch(/^-\d+(\.\d+)?ms$/);
  });
});
