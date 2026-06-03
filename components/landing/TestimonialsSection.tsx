const testimonials = [
  { name: 'Priya Sharma', location: 'Mumbai', avatar: 'PS', text: 'Booked in 2 minutes. Locker opened with my phone. No more dragging luggage around the city. Absolute game changer.' },
  { name: 'Rahul Verma', location: 'Indore', avatar: 'RV', text: 'Stored my laptop bag at the mall while shopping. Clean, secure, seamless. Will definitely use again.' },
  { name: 'Ananya Patel', location: 'Bangalore', avatar: 'AP', text: 'Traveling solo and always worried about my bags. MLock gave me genuine peace of mind.' },
  { name: 'Karan Singh', location: 'Delhi', avatar: 'KS', text: 'UPI payment was instant. OTP unlock worked perfectly. Even got a WhatsApp confirmation. Very professional.' },
];

export function TestimonialsSection() {
  return (
    <section style={{ background: 'var(--gray-light)', padding: '96px 0' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px' }}>

        {/* Header */}
        <div style={{ marginBottom: '64px' }}>
          <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--blue)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '12px' }}>Reviews</p>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(32px, 4vw, 48px)', color: 'var(--black)', lineHeight: 1.1, letterSpacing: '-0.3px' }}>
            Trusted by travellers<br />
            <span style={{ fontStyle: 'italic', color: 'var(--gray)' }}>across India.</span>
          </h2>
        </div>

        {/* Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
          {testimonials.map((t) => (
            <div
              key={t.name}
              style={{ background: '#fff', borderRadius: '18px', padding: '32px', border: '1px solid rgba(0,0,0,0.06)' }}
            >
              {/* Stars */}
              <div style={{ display: 'flex', gap: '3px', marginBottom: '20px' }}>
                {[1,2,3,4,5].map((s) => (
                  <svg key={s} width="14" height="14" viewBox="0 0 14 14" fill="#0071e3">
                    <path d="M7 1l1.8 3.6L13 5.3l-3 2.9.7 4.1L7 10.4l-3.7 1.9.7-4.1-3-2.9 4.2-.7z"/>
                  </svg>
                ))}
              </div>

              <p style={{ fontSize: '15px', color: 'var(--black)', lineHeight: 1.65, marginBottom: '24px', letterSpacing: '-0.1px' }}>
                &ldquo;{t.text}&rdquo;
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(0,113,227,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 600, color: 'var(--blue)', flexShrink: 0 }}>
                  {t.avatar}
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--black)' }}>{t.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--gray)' }}>{t.location}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
