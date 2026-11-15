import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { LanguageRow } from '@/components/profile/LanguageRow';

afterEach(cleanup);

describe('LanguageRow', () => {
  it('names the setting and shows the current language in its own script', () => {
    const { rerender } = render(<LanguageRow language="en" onChange={vi.fn()} />);
    expect(screen.getByText('Language')).toBeTruthy();
    expect(screen.getByText('English')).toBeTruthy();
    rerender(<LanguageRow language="hi" onChange={vi.fn()} />);
    expect(screen.getByText('हिंदी')).toBeTruthy();
  });

  it('shows a switch that is on only for Hindi', () => {
    const { rerender } = render(<LanguageRow language="en" onChange={vi.fn()} />);
    expect(screen.getByRole('switch', { name: 'Language' }).getAttribute('aria-checked')).toBe('false');
    rerender(<LanguageRow language="hi" onChange={vi.fn()} />);
    expect(screen.getByRole('switch', { name: 'Language' }).getAttribute('aria-checked')).toBe('true');
  });

  it('lights up the label of the language in use', () => {
    const { rerender } = render(<LanguageRow language="en" onChange={vi.fn()} />);
    expect(screen.getByText('EN').style.color).toBe('rgb(34, 197, 94)');
    expect(screen.getByText('हि').style.color).toBe('rgb(148, 163, 184)');
    rerender(<LanguageRow language="hi" onChange={vi.fn()} />);
    expect(screen.getByText('EN').style.color).toBe('rgb(148, 163, 184)');
    expect(screen.getByText('हि').style.color).toBe('rgb(34, 197, 94)');
  });

  it('asks for Hindi from English, and for English from Hindi', async () => {
    const onChange = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<LanguageRow language="en" onChange={onChange} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('switch'));
    });
    expect(onChange).toHaveBeenLastCalledWith('hi');
    rerender(<LanguageRow language="hi" onChange={onChange} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('switch'));
    });
    expect(onChange).toHaveBeenLastCalledWith('en');
  });

  it('shows a spinner instead of the switch while the change is applied, then the switch again', async () => {
    let finish: () => void = () => undefined;
    const onChange = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    render(<LanguageRow language="en" onChange={onChange} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByRole('switch')).toBeNull();
    await act(async () => {
      finish();
    });
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('switch')).toBeTruthy();
  });

  it('never leaves the spinner stuck when the change fails', async () => {
    const onChange = vi.fn().mockRejectedValue(new Error('boom'));
    render(<LanguageRow language="en" onChange={onChange} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('switch'));
    });
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('switch')).toBeTruthy();
  });
});
