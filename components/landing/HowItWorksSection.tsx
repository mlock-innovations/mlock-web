export function HowItWorksSection() {
  const steps = [
    {
      number: '01',
      title: 'Find a station',
      description: 'Search by city or landmark. MLock stations are at railway stations, malls, airports, and bus terminals across India.',
      detail: 'GPS · Manual search · Map view',
    },
    {
      number: '02',
      title: 'Book and pay',
      description: 'Pick your locker size and duration. Pay via UPI, card, or MLock wallet. Booking confirmed instantly — no waiting.',
      detail: 'UPI · Cards · MLock Wallet',
    },
    {
      number: '03',
      title: 'Unlock with your phone',
      description: 'Show your QR code at the kiosk, tap via NFC, or enter the OTP. Your locker opens in seconds. No keys. No queues.',
      detail: 'QR Code · NFC · OTP',
    },
  ];

  return (
    <section id="how-it-works" style={{ background: '#fff', padding: '96px 0' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px' }}>

        {/* Header */}
        <div style={{ marginBottom: '64px' }}>
          <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--blue)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '12px' }}>How it works</p>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(32px, 4vw, 48px)', color: 'var(--black)', lineHeight: 1.1, letterSpacing: '-0.3px' }}>
            Three steps.<br />
            <span style={{ fontStyle: 'italic', color: 'var(--gray)' }}>Thirty seconds.</span>
          </h2>
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
          {steps.map((step, i) => (
            <div
              key={i}
              style={{
                display: 'grid',
                gridTemplateColumns: '80px 1fr 1fr',
                gap: '32px',
                alignItems: 'start',
                padding: '40px 0',
                borderTop: '1px solid rgba(0,0,0,0.08)',
              }}
            >
              {/* Number */}
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '42px', color: 'rgba(0,0,0,0.1)', lineHeight: 1, letterSpacing: '-1px', fontStyle: 'italic' }}>
                {step.number}
              </div>

              {/* Title */}
              <div>
                <h3 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--black)', letterSpacing: '-0.2px', lineHeight: 1.3 }}>
                  {step.title}
                </h3>
                <div style={{ display: 'inline-block', marginTop: '12px', fontSize: '11px', fontWeight: 500, color: 'var(--blue)', background: 'rgba(0,113,227,0.08)', padding: '4px 10px', borderRadius: '980px', letterSpacing: '0.02em' }}>
                  {step.detail}
                </div>
              </div>

              {/* Description */}
              <p style={{ fontSize: '15px', color: 'var(--gray)', lineHeight: 1.7 }}>
                {step.description}
              </p>
            </div>
          ))}
          <div style={{ borderTop: '1px solid rgba(0,0,0,0.08)' }} />
        </div>

      </div>
    </section>
  );
}
