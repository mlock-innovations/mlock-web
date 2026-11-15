import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TopupSheet } from '@/components/wallet-screen/TopupSheet';
import type { TopupSheetModel } from '@/components/wallet-screen/TopupSheet';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import hi from '@/lib/i18n/locales/hi.json';
import { formatPaise } from '@/lib/money-flow/format-paise';

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

const NEED_AMOUNT: TopupSheetModel['check'] = { ok: false, reason: 'enter-amount' };
const READY_200: TopupSheetModel['check'] = { ok: true, amountPaise: 20_000 };

interface Options {
  model?: Partial<TopupSheetModel>;
  balancePaise?: number;
  balanceKnown?: boolean;
  open?: boolean;
}

function renderSheet(options: Options = {}) {
  const setPreset = vi.fn();
  const setCustomText = vi.fn();
  const submit = vi.fn((): Promise<void> => Promise.resolve());
  const onClose = vi.fn();
  const topup: TopupSheetModel = {
    presetRupees: null,
    inputText: '',
    setPreset,
    setCustomText,
    check: NEED_AMOUNT,
    submit,
    isRunning: false,
    checkoutOpen: false,
    ...options.model,
  };
  render(
    <TopupSheet
      open={options.open ?? true}
      onClose={onClose}
      balancePaise={options.balancePaise ?? 30_000}
      balanceKnown={options.balanceKnown ?? true}
      topup={topup}
    />,
  );
  return { setPreset, setCustomText, submit, onClose };
}

describe('TopupSheet: opening and the header', () => {
  it('draws nothing while closed', () => {
    renderSheet({ open: false });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is titled Add Money and says how much more the wallet can take', () => {
    renderSheet({ balancePaise: 30_000 });
    expect(screen.getByRole('heading', { name: 'Add Money' })).toBeTruthy();
    expect(screen.getByText(`Max you can add: ${formatPaise(170_000)}`)).toBeTruthy();
  });
});

describe('TopupSheet: the quick amounts', () => {
  it('shows 50, 100, 200 and 500 and marks the chosen one as pressed', () => {
    renderSheet({ model: { presetRupees: 200, inputText: '200', check: READY_200 } });
    expect(screen.getByRole('button', { name: '₹50' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: '₹100' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: '₹200' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: '₹500' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('reports the amount that was tapped', () => {
    const { setPreset } = renderSheet();
    fireEvent.click(screen.getByRole('button', { name: '₹500' }));
    expect(setPreset).toHaveBeenCalledWith(500);
  });

  it('disables an amount that would take the wallet over its limit, and ignores a tap on it', () => {
    const { setPreset } = renderSheet({ balancePaise: 190_000 });
    expect(screen.getByRole('button', { name: '₹50' }).hasAttribute('disabled')).toBe(false);
    expect(screen.getByRole('button', { name: '₹100' }).hasAttribute('disabled')).toBe(false);
    expect(screen.getByRole('button', { name: '₹200' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: '₹500' }).hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '₹500' }));
    expect(setPreset).not.toHaveBeenCalled();
  });
});

describe('TopupSheet: the amount box', () => {
  it('shows the current amount and reports what is typed', () => {
    const { setCustomText } = renderSheet({ model: { inputText: '200', check: READY_200 } });
    const input = screen.getByRole('textbox', { name: en.wallet.enterAmount });
    expect(input).toHaveProperty('value', '200');
    fireEvent.change(input, { target: { value: '12a' } });
    expect(setCustomText).toHaveBeenCalledWith('12a');
  });
});

describe('TopupSheet: the minimum and maximum hint', () => {
  const HINT = 'Minimum ₹50 · Maximum ₹1,700';

  it('is quiet while nothing is wrong', () => {
    renderSheet({ balancePaise: 30_000 });
    expect(screen.getByText(HINT).getAttribute('data-invalid')).toBe('false');
  });

  it('is not an error before an amount is chosen, nor while the balance is unknown', () => {
    renderSheet({ model: { check: { ok: false, reason: 'balance-unknown' } } });
    expect(screen.getByText(HINT).getAttribute('data-invalid')).toBe('false');
  });

  it.each([
    ['below the minimum', { ok: false, reason: 'below-minimum', minPaise: 5_000 } as const],
    ['above the maximum', { ok: false, reason: 'above-maximum', maxAddPaise: 170_000, maxAddRupees: 1_700 } as const],
  ])('turns into an error when the amount is %s', (_name, check) => {
    renderSheet({ model: { inputText: '20', check } });
    expect(screen.getByText(HINT).getAttribute('data-invalid')).toBe('true');
  });

  it('only gives the minimum, and no maximum, when the balance could not be read', () => {
    renderSheet({ balanceKnown: false });
    expect(screen.getByText('Minimum ₹50')).toBeTruthy();
    expect(screen.queryByText(/Max you can add/)).toBeNull();
  });

  it('shows the wallet limit note', () => {
    renderSheet();
    expect(screen.getByText(en.wallet.rbiNote)).toBeTruthy();
  });
});

describe('TopupSheet: the Add button', () => {
  it('says Add Money and is disabled until an amount is chosen', () => {
    renderSheet();
    expect(screen.getByRole('button', { name: 'Add Money' }).hasAttribute('disabled')).toBe(true);
  });

  it('names the amount and pays when the amount is valid', () => {
    const { submit } = renderSheet({ model: { presetRupees: 200, inputText: '200', check: READY_200 } });
    const add = screen.getByRole('button', { name: `Add ${formatPaise(20_000)}` });
    expect(add.hasAttribute('disabled')).toBe(false);
    fireEvent.click(add);
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it('still names the amount but stays disabled when it is too small', () => {
    const { submit } = renderSheet({
      model: { inputText: '20', check: { ok: false, reason: 'below-minimum', minPaise: 5_000 } },
    });
    const add = screen.getByRole('button', { name: `Add ${formatPaise(2_000)}` });
    expect(add.hasAttribute('disabled')).toBe(true);
    fireEvent.click(add);
    expect(submit).not.toHaveBeenCalled();
  });

  it('is busy and disabled while a payment is running, and cannot be closed', () => {
    const { submit, onClose } = renderSheet({
      model: { inputText: '200', check: READY_200, isRunning: true },
    });
    const busy = screen.getByRole('button', { name: 'Processing payment' });
    expect(busy.hasAttribute('disabled')).toBe(true);
    expect(busy.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(busy);
    expect(submit).not.toHaveBeenCalled();
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.hasAttribute('disabled')).toBe(true);
    fireEvent.click(close);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('TopupSheet: closing', () => {
  it('clears the amount and closes from the close button', () => {
    const { setCustomText, onClose } = renderSheet({ model: { inputText: '200', check: READY_200 } });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(setCustomText).toHaveBeenCalledWith('');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('clears the amount and closes on Escape', async () => {
    const { setCustomText, onClose } = renderSheet({ model: { inputText: '200', check: READY_200 } });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(setCustomText).toHaveBeenCalledWith('');
  });

  it('ignores Escape while a payment is running', async () => {
    const { setCustomText, onClose } = renderSheet({ model: { inputText: '200', check: READY_200, isRunning: true } });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(onClose).not.toHaveBeenCalled();
    expect(setCustomText).not.toHaveBeenCalled();
  });
});

describe('TopupSheet: while the payment window is open', () => {
  function modelFor(checkoutOpen: boolean): TopupSheetModel {
    return {
      presetRupees: 200,
      inputText: '200',
      setPreset: vi.fn(),
      setCustomText: vi.fn(),
      check: READY_200,
      submit: vi.fn((): Promise<void> => Promise.resolve()),
      isRunning: checkoutOpen,
      checkoutOpen,
    };
  }

  function sheet(checkoutOpen: boolean) {
    return <TopupSheet open onClose={vi.fn()} balancePaise={30_000} balanceKnown topup={modelFor(checkoutOpen)} />;
  }

  it('is not on screen, so it cannot block the payment window', () => {
    render(sheet(true));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('comes back with the same amount in the box once the payment window is gone', () => {
    const view = render(sheet(true));
    expect(screen.queryByRole('dialog')).toBeNull();
    view.rerender(sheet(false));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: en.wallet.enterAmount })).toHaveProperty('value', '200');
  });

  it('leaves the page tappable: an open sheet locks the page, and hiding it unlocks it', async () => {
    const view = render(sheet(false));
    expect(document.body.style.pointerEvents).toBe('none');
    view.rerender(sheet(true));
    await waitFor(() => expect(document.body.style.pointerEvents).not.toBe('none'));
  });
});

describe('TopupSheet: Hindi', () => {
  it('shows every word in Hindi', async () => {
    await i18n.changeLanguage('hi');
    renderSheet({ model: { inputText: '200', check: READY_200 } });
    expect(screen.getByRole('heading', { name: hi.wallet.addMoney })).toBeTruthy();
    expect(screen.getByText('न्यूनतम ₹50 · अधिकतम ₹1,700')).toBeTruthy();
    expect(screen.getByText(hi.wallet.rbiNote)).toBeTruthy();
    expect(screen.getByRole('button', { name: `${formatPaise(20_000)} जोड़ें` })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'बंद करें' })).toBeTruthy();
  });
});
