import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DUES_HISTORY_QUERY_KEY } from '@/lib/money-flow/dues/query-key';
import { usePayDue } from '@/lib/money-flow/dues/use-pay-due';
import type { UsePayDueDeps } from '@/lib/money-flow/dues/use-pay-due';
import { rawDue, rawHistory } from './fixtures';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const orderEnvelope = {
  success: true,
  data: { razorpay_order_id: 'order_1', amount_paise: 2000, currency: 'INR', booking_due_id: 'd1' },
};

function setup(overrides: Partial<UsePayDueDeps> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const api = { get: vi.fn(), post: vi.fn() };
  const onDialog = vi.fn();
  const checkout = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(
    () => usePayDue({ api, token: 'tok', checkout, onDialog, sleep: async () => {}, ...overrides }),
    { wrapper },
  );
  return { client, invalidate, api, onDialog, checkout, ...hook };
}

describe('usePayDue', () => {
  it('pays from the wallet: shows which charge is busy, then refreshes money data and says it was paid', async () => {
    const { result, api, onDialog, invalidate } = setup();
    const gate = deferred<unknown>();
    api.post.mockReturnValue(gate.promise);

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.payWithWallet('d1');
    });
    expect(result.current.busy).toEqual({ dueId: 'd1', method: 'wallet' });
    expect(api.post).toHaveBeenCalledWith('/api/v1/wallet/dues/pay', { booking_due_id: 'd1', payment_method: 'wallet' }, 'tok');

    await act(async () => {
      gate.resolve({ success: true });
      await pending;
    });

    expect(result.current.busy).toBeNull();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['booking-dues-history'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['wallet-balance'] });
    expect(onDialog).toHaveBeenCalledTimes(1);
    expect(onDialog).toHaveBeenCalledWith(expect.objectContaining({ tone: 'success', messageKey: 'dues.dialog.paidFromWalletMessage' }));
  });

  it('starts only one payment when the button is tapped twice, or another method is tapped meanwhile', async () => {
    const { result, api } = setup();
    const gate = deferred<unknown>();
    api.post.mockReturnValue(gate.promise);

    let first!: Promise<void>;
    act(() => {
      first = result.current.payWithWallet('d1');
      void result.current.payWithWallet('d1');
      void result.current.payWithRazorpay('d2');
    });
    expect(api.post).toHaveBeenCalledTimes(1);

    await act(async () => {
      gate.resolve({ success: true });
      await first;
    });
    expect(result.current.busy).toBeNull();
  });

  it('lets a new payment start once the previous one has finished', async () => {
    const { result, api } = setup();
    api.post.mockResolvedValue({ success: true });
    await act(async () => {
      await result.current.payWithWallet('d1');
    });
    await act(async () => {
      await result.current.payWithWallet('d1');
    });
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it('shows nothing and frees the buttons when the person closes the Razorpay window', async () => {
    const { result, api, onDialog, checkout } = setup();
    api.post.mockResolvedValue(orderEnvelope);
    checkout.mockResolvedValue({ status: 'cancelled' });

    await act(async () => {
      await result.current.payWithRazorpay('d1');
    });

    expect(onDialog).not.toHaveBeenCalled();
    expect(api.get).not.toHaveBeenCalled();
    expect(result.current.busy).toBeNull();
    expect(result.current.confirming).toBe(false);
  });

  it('after Razorpay takes the payment, shows "confirming" until the charge clears, then says it was paid', async () => {
    const { result, client, api, onDialog, checkout } = setup();
    api.post.mockResolvedValue(orderEnvelope);
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    const gate = deferred<unknown>();
    api.get.mockReturnValue(gate.promise);

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.payWithRazorpay('d1');
    });
    await waitFor(() => expect(result.current.confirming).toBe(true));
    expect(result.current.busy).toEqual({ dueId: 'd1', method: 'razorpay' });

    await act(async () => {
      gate.resolve(rawHistory([rawDue({ status: 'cleared', cleared_at: '2026-11-02T11:00:00Z', amount_paid_paise: 3000 })], { pending_total_paise: 0 }));
      await pending;
    });

    expect(onDialog).toHaveBeenCalledWith(expect.objectContaining({ tone: 'success', messageKey: 'dues.dialog.paidRazorpayMessage' }));
    expect(result.current.busy).toBeNull();
    expect(result.current.confirming).toBe(false);
    expect(client.getQueryData(DUES_HISTORY_QUERY_KEY)).toMatchObject({ pendingTotalPaise: 0 });
  });

  it('tells the person the payment was received when the charge has not cleared in time', async () => {
    const { result, api, onDialog, checkout } = setup();
    api.post.mockResolvedValue(orderEnvelope);
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    api.get.mockResolvedValue(rawHistory([rawDue({ status: 'pending' })]));

    await act(async () => {
      await result.current.payWithRazorpay('d1');
    });

    expect(onDialog).toHaveBeenCalledWith(expect.objectContaining({ tone: 'info', titleKey: 'dues.dialog.receivedTitle' }));
    expect(result.current.busy).toBeNull();
  });

  it('says "check your charges", and frees the buttons, if something unexpected breaks after the payment was taken', async () => {
    const { result, api, onDialog, checkout } = setup({
      sleep: async () => {
        throw new Error('timer broke');
      },
    });
    api.post.mockResolvedValue(orderEnvelope);
    checkout.mockResolvedValue({ status: 'paid', paymentId: 'pay_1' });
    api.get.mockResolvedValue(rawHistory([rawDue({ status: 'pending' })]));

    await act(async () => {
      await result.current.payWithRazorpay('d1');
    });

    expect(onDialog).toHaveBeenCalledTimes(1);
    expect(onDialog).toHaveBeenCalledWith(expect.objectContaining({ tone: 'info', titleKey: 'dues.dialog.checkTitle' }));
    expect(result.current.busy).toBeNull();
    expect(result.current.confirming).toBe(false);
  });
});
