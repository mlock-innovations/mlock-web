import '@/lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SubPageHeader } from '@/components/layout/SubPageHeader';

interface ExtraProps {
  action?: ReactNode;
  maxWidth?: number;
}

function renderHeader(extra: ExtraProps = {}) {
  const onBack = vi.fn();
  render(<SubPageHeader title="Saved Stations" onBack={onBack} {...extra} />);
  const title = screen.getByRole('heading', { level: 1, name: 'Saved Stations' });
  const column = title.parentElement as HTMLElement;
  const bar = column.parentElement as HTMLElement;
  const back = screen.getByRole('button', { name: /back/i });
  return { onBack, title, column, bar, back };
}

describe('SubPageHeader', () => {
  it('shows the title as the page heading, in the same style as every page', () => {
    const { title } = renderHeader();
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
  });

  it('has a back button that calls onBack once', () => {
    const { onBack, back } = renderHeader();
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('makes the back button a plain button, never a form submit', () => {
    const { back } = renderHeader();
    expect(back.getAttribute('type')).toBe('button');
  });

  it('puts the back button before the title, in one row', () => {
    const { back, title, column } = renderHeader();
    expect(back.parentElement).toBe(column);
    expect(column.style.display).toBe('flex');
    expect((back.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING) === 0).toBe(false);
  });

  it('pins the bar at the top of the page, above the content', () => {
    const { bar } = renderHeader();
    expect(bar.style.position).toBe('sticky');
    expect(parseFloat(bar.style.top)).toBe(0);
    expect(bar.style.zIndex).toBe('20');
  });

  it('makes the bar white with a thin line under it', () => {
    const { bar } = renderHeader();
    const probe = document.createElement('div');
    probe.style.background = '#fff';
    expect(bar.style.background).toBe(probe.style.background);
    expect(bar.style.borderBottomStyle).toBe('solid');
  });

  it('keeps the content in a 640px column by default', () => {
    const { column } = renderHeader();
    expect(column.style.maxWidth).toBe('640px');
  });

  it('accepts a different column width', () => {
    const { column } = renderHeader({ maxWidth: 800 });
    expect(column.style.maxWidth).toBe('800px');
  });

  it('shows the right-hand slot after the title', () => {
    const { title } = renderHeader({ action: <span data-testid="slot">3</span> });
    const slot = screen.getByTestId('slot');
    expect((title.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING) === 0).toBe(false);
  });

  it('shows nothing at the right when no slot is given', () => {
    const { column } = renderHeader();
    expect(column.children).toHaveLength(2);
  });

  it('keeps a long title on one line', () => {
    const { title } = renderHeader();
    expect(title.style.whiteSpace).toBe('nowrap');
  });
});
