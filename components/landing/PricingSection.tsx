import Link from 'next/link';

const sizes = [
  { size: 'Small', dimensions: '30 × 30 × 45 cm', fits: ['Backpack', 'Handbag', 'Laptop bag'], rate: 20, popular: false },
  { size: 'Medium', dimensions: '45 × 35 × 55 cm', fits: ['Cabin luggage', 'Sports bag', 'Camera bag'], rate: 30, popular: true },
  { size: 'Large', dimensions: '60 × 45 × 75 cm', fits: ['Check-in luggage', 'Large suitcase', 'Oversized bags'], rate: 50, popular: false },
];

export function PricingSection() {
  return (
    <section id="pricing" style={{ background: 'var(--gray-light)', padding: '96px 0' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px' }}>

        {/* Header */}
        <div style={{ marginBottom: '64px' }}>
          <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--blue)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '12px' }}>Pricing</p>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(32px, 4vw, 48px)', color: 'var(--black)', lineHeight: 1.1, letterSpacing: '-0.3px' }}>
            Simple pricing.<br />
            <span style={{ fontStyle: 'italic', color: 'var(--gray)' }}>Pay only for what you use.</span>
          </h2>
        </div>

        {/* Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
          {sizes.map((item) => (
            <div
              key={item.size}
              style={{
                background: item.popular ? 'var(--blue)' : '#fff',
                borderRadius: '18px',
                padding: '32px 28px',
                position: 'relative',
                border: item.popular ? 'none' : '1px solid rgba(0,0,0,0.08)',
                boxShadow: item.popular ? '0 20px 48px rgba(0,113,227,0.3)' : '0 2px 8px rgba(0,0,0,0.04)',
              }}
            >
              {item.popular && (
                <div style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.2)', borderRadius: '980px', padding: '3px 10px', fontSize: '11px', fontWeight: 500, color: '#fff' }}>
                  Most popular
                </div>
              )}

              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 600, color: item.popular ? '#fff' : 'var(--black)', marginBottom: '4px' }}>{item.size}</h3>
                <p style={{ fontSize: '12px', color: item.popular ? 'rgba(255,255,255,0.6)' : 'var(--gray)' }}>{item.dimensions}</p>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: '48px', fontWeight: 400, color: item.popular ? '#fff' : 'var(--black)', letterSpacing: '-1px', lineHeight: 1 }}>₹{item.rate}</span>
                <span style={{ fontSize: '14px', color: item.popular ? 'rgba(255,255,255,0.6)' : 'var(--gray)', marginLeft: '4px' }}>/hour</span>
              </div>

              <div style={{ borderTop: `1px solid ${item.popular ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.06)'}`, paddingTop: '20px', marginBottom: '24px' }}>
                {item.fits.map((f) => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7l3 3 6-6" stroke={item.popular ? '#fff' : '#0071e3'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span style={{ fontSize: '13px', color: item.popular ? 'rgba(255,255,255,0.85)' : 'var(--gray)' }}>{f}</span>
                  </div>
                ))}
              </div>

              <Link
                href="/dashboard"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '11px',
                  borderRadius: '980px',
                  fontSize: '14px',
                  fontWeight: 500,
                  textDecoration: 'none',
                  background: item.popular ? '#fff' : 'var(--blue)',
                  color: item.popular ? 'var(--blue)' : '#fff',
                }}
              >
                Book {item.size.toLowerCase()} locker
              </Link>
            </div>
          ))}
        </div>

        <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--gray)', marginTop: '24px' }}>
          No membership fees · No hidden charges · Full refund if cancelled before booking starts
        </p>

      </div>
    </section>
  );
}
