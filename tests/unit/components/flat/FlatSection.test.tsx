import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FlatSection } from '@/components/flat/FlatSection';

afterEach(cleanup);

describe('FlatSection', () => {
  it('shows the title as a heading with the right-hand content beside it', () => {
    render(
      <FlatSection title="Booking details" right={<button type="button">Edit</button>}>
        <p>Body text</p>
      </FlatSection>,
    );
    expect(screen.getByRole('heading', { name: 'Booking details' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy();
    expect(screen.getByText('Body text')).toBeTruthy();
  });

  it('shows no title row when there is no title', () => {
    render(
      <FlatSection>
        <p>Body text</p>
      </FlatSection>,
    );
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('Body text')).toBeTruthy();
  });

  it('uses the phone app spacing: white, 20px sides, 16px top and bottom', () => {
    const { container } = render(
      <FlatSection title="T">
        <p>x</p>
      </FlatSection>,
    );
    const section = container.querySelector('section');
    expect(section?.className).toContain('bg-white');
    expect(section?.className).toContain('px-5');
    expect(section?.className).toContain('py-4');
  });
});
