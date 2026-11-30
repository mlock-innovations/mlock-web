import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Api } from '@/lib/create-api';
import { VERIFY_MAX_ATTEMPTS } from '@/lib/money-flow/constants';
import type { Sleep } from '@/lib/money-flow/sleep';
import { WALLET_BALANCE_QUERY_KEY } from '@/lib/money-flow/wallet/query-key';
import { useTopup } from '@/lib/money-flow/wallet/use-topup';
import type { UseTopupDeps } from '@/lib/money-flow/wallet/use-topup';
import type { CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';

const instantSleep: Sleep = () => Promise.resolve();

function envelope(balancePaise: number) {
  return { data: { balance_paise: balancePaise, is_locked: false, updated_at: null } };
}

interface SetupOptions {
  balance?: { known: boolean; paise: number };
  checkoutResult?: CheckoutResult;
  sleep?: Sleep;
}

function setup(options: SetupOptions = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const get = vi.fn();
  const post = vi.fn().mockResolvedValue({ data: { razorpay_order_id: 'order_1', amount_paise: 10000 } });
  const checkout = vi.fn<(request: CheckoutRequest) => Promise<CheckoutResult>>();
  checkout.mockResolvedValue(options.checkoutResult ?? { status: 'paid', paymentId: 'pay_1' });
  const onFailureDialog = vi.fn();
  const deps: UseTopupDeps = {
    api: { get, post } as unknown as Pick<Api, 'get' | 'post'>,
    token: 'tok',
    checkout,
    sleep: options.sleep ?? instantSleep,
    balance: options.balance ?? { known: true, paise: 5000 },
    onFailureDialog,
  };
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  const hook = renderHook(() => useTopup(deps), { wrapper });
  return { ...hook, queryClient, invalidate, get, post, checkout, onFailureDialog };
}

describe('useTopup: choosing an amount', () => {
  it('starts with nothing chosen', () => {
    const { result } = setup();
    expect(result.current.presetRupees).toBeNull();
    expect(result.current.inputText).toBe('');
    expect(result.current.check).toEqual({ ok: false, reason: 'enter-amount' });
  });

  it('shows a quick-pick in the amount box', () => {
    const { result } = setup();
    act(() => result.current.setPreset(100));
    expect(result.current.presetRupees).toBe(100);
    expect(result.current.inputText).toBe('100');
    expect(result.current.check).toEqual({ ok: true, amountPaise: 10000 });
  });

  it('keeps only digits when typing, and typing clears the quick-pick', () => {
    const { result } = setup();
    act(() => result.current.setPreset(100));
    act(() => result.current.setCustomText('abc25'));
    expect(result.current.presetRupees).toBeNull();
    expect(result.current.inputText).toBe('25');
    expect(result.current.check).toEqual({ ok: false, reason: 'below-minimum', minPaise: 5000 });
  });

  it('says how much room is left when the amount would take the wallet over its limit', () => {
    const { result } = setup({ balance: { known: true, paise: 195000 } });
    act(() => result.current.setPreset(100));
    expect(result.current.check).toEqual({
      ok: false,
      reason: 'above-maximum',
      maxAddPaise: 5000,
      maxAddRupees: 50,
    });
  });

  it('refuses an amount while the balance is unknown', () => {
    const { result } = setup({ balance: { known: false, paise: 0 } });
    act(() => result.current.setPreset(100));
    expect(result.current.check).toEqual({ ok: false, reason: 'balance-unknown' });
  });
});

describe('useTopup: paying', () => {
  it('does nothing when the amount is not valid', async () => {
    const { result, post } = setup();
    await act(async () => {
      await result.current.submit();
    });
    expect(post).not.toHaveBeenCalled();
    expect(result.current.verify).toBeNull();
  });

  it('shows "verifying" once the payment is taken, then "success" when the wallet shows the money', async () => {
    const { result, get } = setup();
    let resolveLook!: (value: unknown) => void;
    get.mockReturnValueOnce(new Promise((resolve) => (resolveLook = resolve)));
    act(() => result.current.setPreset(100));
    act(() => {
      void result.current.submit();
    });
    await waitFor(() => expect(result.current.verify).toEqual({ status: 'verifying', amountPaise: 10000 }));
    await act(async () => {
      resolveLook(envelope(15000));
    });
    await waitFor(() => expect(result.current.verify).toEqual({ status: 'success', amountPaise: 10000 }));
    expect(result.current.presetRupees).toBeNull();
    expect(result.current.inputText).toBe('');
    expect(result.current.isRunning).toBe(false);
  });

  it('writes every balance it sees into the balance cache and refreshes all money data afterwards', async () => {
    const { result, get, queryClient, invalidate } = setup();
    get.mockResolvedValue(envelope(15000));
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(queryClient.getQueryData(WALLET_BALANCE_QUERY_KEY)).toEqual({
      balancePaise: 15000,
      isLocked: false,
      updatedAt: null,
    });
    expect(invalidate).toHaveBeenCalled();
  });

  it('shows "still processing" when the payment was taken but the wallet never shows it', async () => {
    const { result, get } = setup();
    get.mockResolvedValue(envelope(5000));
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(get).toHaveBeenCalledTimes(VERIFY_MAX_ATTEMPTS);
    expect(result.current.verify).toEqual({ status: 'error', amountPaise: 10000 });
    expect(result.current.inputText).toBe('');
  });

  it('never says "failed" if something unexpected breaks after the payment was taken', async () => {
    const { result, get } = setup({ sleep: () => Promise.reject(new Error('timer broke')) });
    get.mockResolvedValue(envelope(5000));
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(result.current.verify?.status).toBe('error');
  });

  it('shows the failure and keeps the amount when the payment failed', async () => {
    const { result, get, onFailureDialog } = setup({
      checkoutResult: { status: 'failed', description: 'Card declined' },
    });
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(get).not.toHaveBeenCalled();
    expect(onFailureDialog).toHaveBeenCalledTimes(1);
    expect(onFailureDialog).toHaveBeenCalledWith({
      tone: 'error',
      titleKey: 'wallet.paymentFailed',
      messageKey: null,
      messageText: 'Card declined',
    });
    expect(result.current.verify).toBeNull();
    expect(result.current.presetRupees).toBe(100);
  });

  it('shows nothing and keeps the amount when the person closed the payment window', async () => {
    const { result, onFailureDialog } = setup({ checkoutResult: { status: 'cancelled' } });
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(onFailureDialog).not.toHaveBeenCalled();
    expect(result.current.verify).toBeNull();
    expect(result.current.presetRupees).toBe(100);
  });

  it('starts only one payment when Add is tapped twice at once', async () => {
    const { result, get, post } = setup();
    get.mockResolvedValue(envelope(15000));
    act(() => result.current.setPreset(100));
    await act(async () => {
      await Promise.all([result.current.submit(), result.current.submit()]);
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('closes the confirming dialog when dismissed', async () => {
    const { result, get } = setup();
    get.mockResolvedValue(envelope(15000));
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(result.current.verify?.status).toBe('success');
    act(() => result.current.dismissVerify());
    expect(result.current.verify).toBeNull();
  });
});

describe('useTopup: the payment window', () => {
  it('is not open before anything is paid', () => {
    const { result } = setup();
    expect(result.current.checkoutOpen).toBe(false);
  });

  it('stays closed while the order is still being made, so the sheet keeps its spinner', async () => {
    const { result, post, checkout } = setup({ checkoutResult: { status: 'cancelled' } });
    let answer!: (value: unknown) => void;
    post.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    act(() => result.current.setPreset(100));
    act(() => {
      void result.current.submit();
    });
    await waitFor(() => expect(result.current.isRunning).toBe(true));
    expect(result.current.checkoutOpen).toBe(false);
    expect(checkout).not.toHaveBeenCalled();
    await act(async () => {
      answer({ data: { razorpay_order_id: 'order_1', amount_paise: 10000 } });
    });
    await waitFor(() => expect(checkout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.isRunning).toBe(false));
  });

  it('is open while Razorpay is asked to show its window, and closed again once it is cancelled', async () => {
    const { result, checkout } = setup();
    let finish!: (value: CheckoutResult) => void;
    checkout.mockReturnValueOnce(new Promise<CheckoutResult>((resolve) => (finish = resolve)));
    act(() => result.current.setPreset(100));
    act(() => {
      void result.current.submit();
    });
    await waitFor(() => expect(result.current.checkoutOpen).toBe(true));
    expect(result.current.isRunning).toBe(true);
    await act(async () => {
      finish({ status: 'cancelled' });
    });
    await waitFor(() => expect(result.current.checkoutOpen).toBe(false));
    expect(result.current.isRunning).toBe(false);
  });

  it('is closed again after a failed payment, which keeps the amount for another try', async () => {
    const { result, onFailureDialog } = setup({ checkoutResult: { status: 'failed', description: 'Card declined' } });
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(result.current.checkoutOpen).toBe(false);
    expect(result.current.inputText).toBe('100');
    expect(onFailureDialog).toHaveBeenCalledTimes(1);
  });

  it('never opens when the order could not be made', async () => {
    const { result, post, checkout } = setup();
    post.mockRejectedValueOnce(new Error('network'));
    act(() => result.current.setPreset(100));
    await act(async () => {
      await result.current.submit();
    });
    expect(checkout).not.toHaveBeenCalled();
    expect(result.current.checkoutOpen).toBe(false);
  });

  it('stays open after a taken payment until the whole attempt ends, so the sheet cannot flash back', async () => {
    const { result, get } = setup();
    let resolveLook!: (value: unknown) => void;
    get.mockReturnValueOnce(new Promise((resolve) => (resolveLook = resolve)));
    act(() => result.current.setPreset(100));
    act(() => {
      void result.current.submit();
    });
    await waitFor(() => expect(result.current.verify).toEqual({ status: 'verifying', amountPaise: 10000 }));
    expect(result.current.checkoutOpen).toBe(true);
    await act(async () => {
      resolveLook(envelope(15000));
    });
    await waitFor(() => expect(result.current.verify).toEqual({ status: 'success', amountPaise: 10000 }));
    expect(result.current.checkoutOpen).toBe(false);
  });
});
