import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FAQItem } from '@/components/profile/FAQItem';
import { Section } from '@/components/profile/Section';

describe('Section', () => {
  it('shows its title and what is inside it', () => {
    render(
      <Section title="Help & Support">
        <p>inside</p>
      </Section>,
    );
    expect(screen.getByText('Help & Support')).toBeTruthy();
    expect(screen.getByText('inside')).toBeTruthy();
  });
});

describe('FAQItem', () => {
  it('shows only the question at first', () => {
    render(<FAQItem q="How do I book?" a="Open the Home tab." />);
    expect(screen.getByText('How do I book?')).toBeTruthy();
    expect(screen.queryByText('Open the Home tab.')).toBeNull();
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the answer when the question is pressed, and hides it when pressed again', () => {
    render(<FAQItem q="How do I book?" a="Open the Home tab." />);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Open the Home tab.')).toBeTruthy();
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button'));
    expect(screen.queryByText('Open the Home tab.')).toBeNull();
  });

  it('keeps each question open or closed on its own', () => {
    render(
      <>
        <FAQItem q="First?" a="First answer." />
        <FAQItem q="Second?" a="Second answer." />
      </>,
    );
    fireEvent.click(screen.getByText('First?'));
    expect(screen.getByText('First answer.')).toBeTruthy();
    expect(screen.queryByText('Second answer.')).toBeNull();
  });
});
