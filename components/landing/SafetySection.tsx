const features = [
  { title: 'CCTV surveillance', description: 'Every station monitored 24/7 by HD cameras. Footage retained for 30 days.', icon: '📹' },
  { title: 'AES-256 encryption', description: 'Every unlock command signed with a unique cryptographic token. Impossible to forge.', icon: '🔐' },
  { title: 'Insured up to ₹10,000', description: 'All stored items covered per booking. File a claim within 24 hours via support.', icon: '🛡️' },
  { title: 'Tamper detection', description: 'Built-in sensors trigger an immediate alert on any forced entry attempt.', icon: '⚡' },
  { title: 'Offline unlock', description: 'Cryptographic offline tokens generated on your device. Works without internet.', icon: '📴' },
  { title: '24/7 support', description: 'Chat, phone, and at-station emergency contacts. Always someone available.', icon: '💬' },
];

export function SafetySection() {
  return (
    <section style={{ background: '#fff', padding: '96px 0' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px' }}>

        {/* Header */}
        <div style={{ marginBottom: '64px' }}>
          <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--blue)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '12px' }}>Security</p>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(32px, 4vw, 48px)', color: 'var(--black)', lineHeight: 1.1, letterSpacing: '-0.3px', maxWidth: '560px' }}>
            Built secure from<br />
            <span style={{ fontStyle: 'italic', color: 'var(--gray)' }}>the ground up.</span>
          </h2>
        </div>

        {/* Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1px', background: 'rgba(0,0,0,0.06)', borderRadius: '18px', overflow: 'hidden' }}>
          {features.map((f) => (
            <div
              key={f.title}
              style={{ background: '#fff', padding: '32px 28px' }}
            >
              <div style={{ fontSize: '24px', marginBottom: '16px' }}>{f.icon}</div>
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)', marginBottom: '8px', letterSpacing: '-0.1px' }}>{f.title}</h3>
              <p style={{ fontSize: '13px', color: 'var(--gray)', lineHeight: 1.6 }}>{f.description}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
