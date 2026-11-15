import { cleanup, render, screen } from '@testing-library/react';
import { IoCheckmark } from 'react-icons/io5';
import { afterEach, describe, expect, it } from 'vitest';
import { StatusTag } from '@/components/flat/StatusTag';

afterEach(cleanup);

describe('StatusTag', () => {
  it('shows the label next to an icon', () => {
    const { container } = render(
      <StatusTag label="Completed" icon={IoCheckmark} color="#16a34a" bg="#f0fdf4" />,
    );
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('uses the given text and background colours', () => {
    const { container } = render(
      <StatusTag label="Completed" icon={IoCheckmark} color="#16a34a" bg="#f0fdf4" />,
    );
    const reference = document.createElement('span');
    reference.style.color = '#16a34a';
    reference.style.backgroundColor = '#f0fdf4';
    const tag = container.firstElementChild as HTMLElement;
    expect(tag.style.color).toBe(reference.style.color);
    expect(tag.style.backgroundColor).toBe(reference.style.backgroundColor);
  });
});
