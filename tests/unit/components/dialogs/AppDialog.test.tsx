import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import {
  AppDialogProvider,
  useAppDialog,
  type DialogOptions,
} from '@/components/dialogs/AppDialog';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Harness({ options }: { options: DialogOptions }) {
  const { show } = useAppDialog();
  return (
    <button type="button" onClick={() => show(options)}>
      open
    </button>
  );
}

function openDialog(options: DialogOptions) {
  render(
    <AppDialogProvider>
      <Harness options={options} />
    </AppDialogProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'open' }));
}

describe('AppDialog', () => {
  it('shows the title and message when show() is called', () => {
    openDialog({ title: 'Log Out', message: 'Are you sure you want to log out?' });
    expect(screen.getByRole('dialog', { name: 'Log Out' })).toBeTruthy();
    expect(screen.getByText('Are you sure you want to log out?')).toBeTruthy();
  });

  it('offers a single OK button that closes the dialog when no buttons are given', () => {
    openDialog({ title: 'Saved' });
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the dialog and runs the pressed button once', () => {
    const onPress = vi.fn();
    openDialog({
      title: 'Log Out',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress },
      ],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('puts two buttons side by side and stacks three or more', () => {
    openDialog({ title: 'Two', buttons: [{ text: 'No' }, { text: 'Yes' }] });
    expect(screen.getByRole('button', { name: 'No' }).parentElement?.className).not.toContain('flex-col');
    cleanup();
    openDialog({ title: 'Three', buttons: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] });
    expect(screen.getByRole('button', { name: 'A' }).parentElement?.className).toContain('flex-col');
  });

  it('keeps a destructive button disabled until the exact word is typed', () => {
    const onPress = vi.fn();
    openDialog({
      title: 'Delete account',
      message: 'This cannot be undone.',
      requireTypedConfirmation: 'DELETE',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress },
      ],
    });
    const input = screen.getByPlaceholderText('Type DELETE here');
    const deleteButton = screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement;
    expect(deleteButton.disabled).toBe(true);
    fireEvent.change(input, { target: { value: 'delete' } });
    expect(deleteButton.disabled).toBe(true);
    fireEvent.change(input, { target: { value: 'DELETE' } });
    expect(deleteButton.disabled).toBe(false);
    fireEvent.click(deleteButton);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape without running any button', () => {
    const onPress = vi.fn();
    openDialog({ title: 'Log Out', buttons: [{ text: 'Log Out', onPress }] });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows the icon when one is given', () => {
    openDialog({ title: 'Careful', icon: IoAlertCircleOutline, iconColor: '#d97706', iconBg: '#fffbeb' });
    expect(screen.getByRole('dialog').querySelector('svg')).toBeTruthy();
  });

  it('refuses to be used outside its provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderHook(() => useAppDialog())).toThrow(
      'useAppDialog must be used within an AppDialogProvider',
    );
  });
});
