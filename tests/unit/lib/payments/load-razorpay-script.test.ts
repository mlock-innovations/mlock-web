import { afterEach, describe, expect, it } from 'vitest';
import { loadRazorpayScript } from '@/lib/payments/load-razorpay-script';

const SELECTOR = 'script[src^="https://checkout.razorpay.com"]';

function scripts() {
  return document.head.querySelectorAll(SELECTOR);
}

function installRazorpay() {
  Object.defineProperty(window, 'Razorpay', { value: function Razorpay() {}, configurable: true, writable: true });
}

afterEach(() => {
  Reflect.deleteProperty(window, 'Razorpay');
  scripts().forEach((script) => script.remove());
});

describe('loadRazorpayScript', () => {
  it('does nothing when Razorpay is already there', async () => {
    installRazorpay();
    await expect(loadRazorpayScript()).resolves.toBeUndefined();
    expect(scripts()).toHaveLength(0);
  });

  it('adds the script once for overlapping calls and finishes when it loads', async () => {
    const first = loadRazorpayScript();
    const second = loadRazorpayScript();
    expect(scripts()).toHaveLength(1);
    installRazorpay();
    scripts()[0]?.dispatchEvent(new Event('load'));
    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
  });

  it('fails when the script cannot be loaded, and can be tried again', async () => {
    const first = loadRazorpayScript();
    scripts()[0]?.dispatchEvent(new Event('error'));
    await expect(first).rejects.toThrow(/could not be loaded/);
    expect(scripts()).toHaveLength(0);

    const second = loadRazorpayScript();
    expect(scripts()).toHaveLength(1);
    installRazorpay();
    scripts()[0]?.dispatchEvent(new Event('load'));
    await expect(second).resolves.toBeUndefined();
  });

  it('fails when the script loads but Razorpay is still missing', async () => {
    const attempt = loadRazorpayScript();
    scripts()[0]?.dispatchEvent(new Event('load'));
    await expect(attempt).rejects.toThrow(/did not start/);
    expect(scripts()).toHaveLength(0);
  });
});
