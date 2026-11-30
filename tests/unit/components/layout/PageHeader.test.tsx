import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PageHeader } from '@/components/layout/PageHeader';

function bar(container: HTMLElement): HTMLElement {
  return container.firstElementChild as HTMLElement;
}

function column(container: HTMLElement): HTMLElement {
  return bar(container).firstElementChild as HTMLElement;
}

describe('PageHeader', () => {
  it('shows the title as the page heading', () => {
    render(<PageHeader title="Account" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Account' })).toBeTruthy();
  });

  it('uses the same title style on every page: 22px, weight 700', () => {
    render(<PageHeader title="Account" />);
    const title = screen.getByRole('heading', { level: 1 });
    expect(title.style.fontSize).toBe('22px');
    expect(title.style.fontWeight).toBe('700');
  });

  it('stays pinned to the top of the scrolling area', () => {
    const { container } = render(<PageHeader title="Account" />);
    expect(bar(container).style.position).toBe('sticky');
    expect(['0', '0px']).toContain(bar(container).style.top);
  });

  it('sits above the content that scrolls underneath it', () => {
    const { container } = render(<PageHeader title="Account" />);
    expect(Number(bar(container).style.zIndex)).toBeGreaterThanOrEqual(10);
  });

  it('has a solid white background and a thin line underneath', () => {
    const { container } = render(<PageHeader title="Account" />);
    const probe = document.createElement('div');
    probe.style.background = '#fff';
    expect(bar(container).style.background).toBe(probe.style.background);
    expect(bar(container).style.borderBottomStyle).toBe('solid');
    expect(bar(container).style.borderBottomWidth).toBe('1px');
  });

  it('runs the full width, with its content in a 640px column by default', () => {
    const { container } = render(<PageHeader title="Account" />);
    expect(bar(container).style.maxWidth).toBe('');
    expect(column(container).style.maxWidth).toBe('640px');
  });

  it('uses the column width the page asks for', () => {
    const { container } = render(<PageHeader title="Notifications" maxWidth={480} />);
    expect(column(container).style.maxWidth).toBe('480px');
  });

  it('keeps 20px of side space inside the column so the title lines up with the page content', () => {
    const { container } = render(<PageHeader title="Account" />);
    expect(column(container).style.paddingLeft).toBe('20px');
    expect(column(container).style.paddingRight).toBe('20px');
  });

  it('lays the title and the action out in one row', () => {
    const { container } = render(<PageHeader title="Account" />);
    expect(column(container).style.display).toBe('flex');
    expect(column(container).style.justifyContent).toBe('space-between');
    expect(column(container).style.alignItems).toBe('center');
  });

  it('shows an action on the right when one is given', () => {
    const onClick = vi.fn();
    const { container } = render(<PageHeader title="Notifications" action={<button type="button" onClick={onClick}>Mark all read</button>} />);
    const button = within(bar(container)).getByRole('button', { name: 'Mark all read' });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('adds no extra space when there is no action', () => {
    const { container } = render(<PageHeader title="Account" />);
    expect(column(container).children).toHaveLength(1);
  });
});
