import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModalCard, ModalDescription, ModalTitle } from '@/components/dialogs/ModalCard';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ModalCard', () => {
  it('shows a dialog named after its title, with its content', () => {
    render(
      <ModalCard open onOpenChange={vi.fn()} hasDescription>
        <ModalTitle>Log Out</ModalTitle>
        <ModalDescription>Are you sure?</ModalDescription>
        <p>Extra content</p>
      </ModalCard>,
    );
    expect(screen.getByRole('dialog', { name: 'Log Out' })).toBeTruthy();
    expect(screen.getByText('Are you sure?')).toBeTruthy();
    expect(screen.getByText('Extra content')).toBeTruthy();
  });

  it('renders nothing while closed', () => {
    render(
      <ModalCard open={false} onOpenChange={vi.fn()} hasDescription={false}>
        <ModalTitle>Hidden</ModalTitle>
      </ModalCard>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks to close on Escape, unless Escape is switched off', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <ModalCard open onOpenChange={onOpenChange} hasDescription={false}>
        <ModalTitle>Title</ModalTitle>
      </ModalCard>,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockClear();
    rerender(
      <ModalCard open onOpenChange={onOpenChange} closeOnEscape={false} hasDescription={false}>
        <ModalTitle>Title</ModalTitle>
      </ModalCard>,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('does not trigger the missing-description warning when it has no description', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <ModalCard open onOpenChange={vi.fn()} hasDescription={false}>
        <ModalTitle>Title only</ModalTitle>
      </ModalCard>,
    );
    expect(warn.mock.calls.flat().join(' ')).not.toContain('Description');
  });
});
