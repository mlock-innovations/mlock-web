import Link from 'next/link';

const cols = [
  {
    heading: 'Product',
    links: [
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Find a station', href: '/stations' },
      { label: 'Book a locker', href: '/booking' },
    ],
  },
  {
    heading: 'Support',
    links: [
      { label: 'FAQ', href: '#faq' },
      { label: 'Contact us', href: '/support' },
      { label: 'AI assistant', href: '/support' },
      { label: 'support@mlock.in', href: 'mailto:support@mlock.in' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Terms of service', href: '/terms' },
      { label: 'Refund policy', href: '/refund' },
      { label: 'About MLock', href: '/about' },
    ],
  },
];

export function Footer() {
  return (
    <footer style={{ background: 'var(--gray-light)', borderTop: '1px solid rgba(0,0,0,0.08)' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '64px 22px 40px' }}>

        {/* Top row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, auto)', gap: '64px', marginBottom: '48px', alignItems: 'start' }}>

          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '12px' }}>
              <div style={{ width: '24px', height: '24px', background: 'var(--blue)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: '#fff', fontWeight: 700, fontSize: '11px' }}>M</span>
              </div>
              <span style={{ fontWeight: 600, fontSize: '15px', color: 'var(--black)' }}>MLock</span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--gray)', lineHeight: 1.6, maxWidth: '220px' }}>
              Smart locker stations at railway stations, malls, and airports across India.
            </p>
          </div>

          {/* Link columns */}
          {cols.map((col) => (
            <div key={col.heading}>
              <h3 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--black)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '16px' }}>
                {col.heading}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {col.links.map((l) => (
                  <Link
                    key={l.label}
                    href={l.href}
                    style={{ fontSize: '13px', color: 'var(--gray)', textDecoration: 'none' }}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom row */}
        <div style={{ borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ fontSize: '12px', color: 'var(--gray)' }}>
            © {new Date().getFullYear()} MLock LLP. All rights reserved.
          </p>
          <p style={{ fontSize: '12px', color: 'var(--gray)' }}>
            Made with care in India 🇮🇳
          </p>
        </div>

      </div>
    </footer>
  );
}
