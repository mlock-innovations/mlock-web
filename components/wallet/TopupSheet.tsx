'use client';

import { useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { api } from '@/lib/api';

const MAX_WALLET_PAISE = 200000;
const MIN_TOPUP_PAISE = 5000;
const PRESET_AMOUNTS = [50, 100, 200, 500];
const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  theme?: { color?: string };
  modal?: { ondismiss?: () => void };
}
interface RazorpayInstance {
  open: () => void;
}
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) { resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay'));
    document.body.appendChild(script);
  });
}

function formatAmount(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}

interface TopupOrderResult {
  data: { razorpay_order_id: string; amount_paise: number; currency: string };
}

export function TopupSheet({
  open, onOpenChange, currentBalancePaise, token, onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentBalancePaise: number;
  token: string;
  onSuccess: () => void;
}) {
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxAddPaise = MAX_WALLET_PAISE - currentBalancePaise;
  const maxAddRupees = Math.floor(maxAddPaise / 100);

  const getAmountPaise = (): number | null => {
    if (selectedPreset !== null) return selectedPreset * 100;
    const parsed = parseInt(customAmount, 10);
    return !isNaN(parsed) && parsed > 0 ? parsed * 100 : null;
  };
  const amountPaise = getAmountPaise();

  const handleTopup = async () => {
    setError(null);
    if (!amountPaise) { setError('Please select or enter an amount.'); return; }
    if (amountPaise < MIN_TOPUP_PAISE) { setError(`Minimum top-up is ₹${MIN_TOPUP_PAISE / 100}.`); return; }
    if (amountPaise > maxAddPaise) { setError(`You can only add up to ₹${maxAddRupees} more. Wallet cannot exceed ₹2,000.`); return; }

    setIsProcessing(true);
    try {
      await loadRazorpayScript();
      const res = await api.post<TopupOrderResult>('/api/v1/wallet/topup/initiate', { amount_paise: amountPaise }, token);
      const order = res.data;

      if (!window.Razorpay) throw new Error('Razorpay failed to load');
      const rzp = new window.Razorpay({
        key: RAZORPAY_KEY_ID,
        amount: order.amount_paise,
        currency: order.currency,
        name: 'MLock',
        description: 'MLock Wallet Top-up',
        order_id: order.razorpay_order_id,
        theme: { color: '#0f172a' },
        handler: () => {
          setIsProcessing(false);
          onOpenChange(false);
          // Call immediately in case webhook already processed, then again
          // after 6 seconds as a safety net for slow webhook delivery.
          onSuccess();
          setTimeout(onSuccess, 6000);
        },
        modal: {
          ondismiss: () => setIsProcessing(false),
        },
      });
      rzp.open();
    } catch {
      setError('Payment failed. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" showCloseButton={false} className="rounded-t-[28px] bg-white border-0 max-h-[90vh]">
        <div style={{ maxWidth: 480, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
          <div style={{ width: 40, height: 4, background: '#e2e8f0', borderRadius: 2, margin: '10px auto 0' }} />

          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '14px 20px 6px' }}>
            <div>
              <SheetTitle className="text-xl font-extrabold text-[#0f172a]">Add Money</SheetTitle>
              <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>Max you can add: {formatAmount(maxAddPaise)}</p>
            </div>
            <button onClick={() => onOpenChange(false)} style={{ width: 32, height: 32, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <X size={18} color="#64748b" />
            </button>
          </div>

          <div style={{ overflowY: 'auto', padding: '0 20px' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginBottom: 10 }}>Select Amount</p>
            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              {PRESET_AMOUNTS.map((amount) => {
                const disabled = amount * 100 > maxAddPaise;
                const selected = selectedPreset === amount;
                return (
                  <button
                    key={amount}
                    disabled={disabled}
                    onClick={() => { setSelectedPreset(amount); setCustomAmount(''); }}
                    style={{
                      flex: 1, padding: '14px 0', borderRadius: 16, border: `1.5px solid ${selected ? '#0f172a' : '#e2e8f0'}`,
                      fontWeight: 700, fontSize: 15,
                      background: selected ? '#0f172a' : disabled ? '#f8fafc' : '#f8fafc',
                      color: selected ? '#fff' : disabled ? '#94a3b8' : '#0f172a',
                      opacity: disabled ? 0.4 : 1,
                    }}
                  >
                    ₹{amount}
                  </button>
                );
              })}
            </div>

            <p style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginBottom: 10 }}>Or Enter Custom Amount</p>
            <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: 16, padding: '0 16px', height: 54, marginBottom: 16 }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', marginRight: 8 }}>₹</span>
              <input
                style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: 20, fontWeight: 700, color: '#0f172a' }}
                placeholder={`50 – ${maxAddRupees}`}
                value={customAmount}
                onChange={(e) => { setCustomAmount(e.target.value.replace(/\D/g, '').slice(0, 4)); setSelectedPreset(null); }}
              />
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 12, marginBottom: 20, fontSize: 12, color: '#64748b' }}>
              MLock Wallet balance cannot exceed ₹2,000 (RBI guidelines)
            </div>

            {error && <div style={{ fontSize: 13, color: '#dc2626', marginBottom: 16 }}>{error}</div>}
          </div>

          <div style={{ padding: '4px 20px 24px' }}>
            <button
              onClick={handleTopup}
              disabled={!amountPaise || isProcessing}
              style={{
                width: '100%', padding: '16px', borderRadius: 16, border: 'none',
                background: (!amountPaise || isProcessing) ? '#94a3b8' : '#0f172a', color: '#fff',
                fontWeight: 800, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}
            >
              {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <><Plus size={18} /> {amountPaise ? `Add ${formatAmount(amountPaise)}` : 'Add Money'}</>}
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
