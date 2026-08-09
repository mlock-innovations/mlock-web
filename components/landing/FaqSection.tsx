'use client';

import { useState } from 'react';

const faqs = [
  { q: 'How do I unlock my locker?', a: 'Three ways: show your QR code at the kiosk, tap your phone via NFC, or enter the OTP sent to your mobile. All three work instantly — no keys, no staff needed.' },
  { q: 'What if my phone runs out of battery?', a: 'Use the OTP method from any phone, or ask station staff to verify with your phone number and ID. Offline tokens also work without internet.' },
  { q: 'What is the minimum booking duration?', a: 'Minimum is 1 hour. There is no hard maximum — book for as long as you need. For bookings over 7 days please contact support.' },
  { q: 'Can I extend my booking after it starts?', a: 'Yes. Extend anytime before expiry from the app or website. Pay for the extra hours and your timer resets immediately.' },
  { q: 'What is the refund policy?', a: 'Cancel before the booking starts for a full refund to your MLock wallet instantly. After it starts, no refund is available. Refunds to original payment source take 3–5 business days.' },
  { q: 'Is my luggage insured?', a: 'Yes. All items are covered up to ₹10,000 per booking. File a claim within 24 hours of your booking ending via our support team.' },
  { q: 'Which payment methods do you accept?', a: 'All major UPI apps (GPay, PhonePe, Paytm), credit and debit cards, net banking, and your MLock wallet.' },
];

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" style={{ background: '#fff', padding: '96px 0' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px' }}>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '80px', alignItems: 'start' }}>

          {/* Left */}
          <div style={{ position: 'sticky', top: '80px' }}>
            <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--blue)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '12px' }}>FAQ</p>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(28px, 3vw, 40px)', color: 'var(--black)', lineHeight: 1.15, letterSpacing: '-0.3px', marginBottom: '16px' }}>
              Questions<br />
              <span style={{ fontStyle: 'italic', color: 'var(--gray)' }}>answered.</span>
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--gray)', lineHeight: 1.6 }}>
              Still have questions?{' '}
              <a href="mailto:support@mlock.in" style={{ color: 'var(--blue)', textDecoration: 'underline' }}>Write to us</a>
            </p>
          </div>

          {/* Right — accordion */}
          <div>
            {faqs.map((faq, i) => (
              <div key={i} style={{ borderTop: '1px solid rgba(0,0,0,0.08)' }}>
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: '16px' }}
                >
                  <span style={{ fontSize: '15px', fontWeight: 500, color: 'var(--black)', letterSpacing: '-0.1px' }}>{faq.q}</span>
                  <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: open === i ? 'var(--blue)' : 'rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s', transform: open === i ? 'rotate(45deg)' : 'rotate(0deg)' }}>
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M5 1v8M1 5h8" stroke={open === i ? '#fff' : '#666'} strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </span>
                </button>
                <div style={{ maxHeight: open === i ? '200px' : '0', overflow: 'hidden', transition: 'max-height 0.35s cubic-bezier(0.16,1,0.3,1)' }}>
                  <p style={{ fontSize: '14px', color: 'var(--gray)', lineHeight: 1.7, paddingBottom: '20px', maxWidth: '480px' }}>{faq.a}</p>
                </div>
              </div>
            ))}
            <div style={{ borderTop: '1px solid rgba(0,0,0,0.08)' }} />
          </div>

        </div>
      </div>
    </section>
  );
}
