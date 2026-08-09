'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';

const NetworkCanvas = dynamic(
  () => import('./NetworkCanvas').then((m) => m.NetworkCanvas),
  { ssr: false }
);

export function HeroSection() {
  return (
    <section style={{ background: '#000', height: '100vh', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

      <div style={{ position: 'absolute', top: '-150px', right: '-100px', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(41,151,255,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '-100px', left: '-100px', width: '350px', height: '350px', background: 'radial-gradient(circle, rgba(41,151,255,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: '1100px', width: '100%', margin: '0 auto', padding: '0 60px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '64px', alignItems: 'center' }}>

          <div>
            <div className="hero-fade-1" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(41,151,255,0.1)', border: '1px solid rgba(41,151,255,0.25)', borderRadius: '980px', padding: '5px 14px', marginBottom: '24px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#2997ff', display: 'inline-block', boxShadow: '0 0 8px rgba(41,151,255,0.8)' }} />
              <span style={{ fontSize: '12px', color: '#2997ff', fontWeight: 500, letterSpacing: '0.02em' }}>Now live in Indore</span>
            </div>

            <h1 className="hero-fade-2" style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(38px, 4.5vw, 60px)', lineHeight: 1.06, letterSpacing: '-0.5px', color: '#ffffff', marginBottom: '20px' }}>
              Store your bags.<br />
              <span style={{ fontStyle: 'italic', color: '#2997ff' }}>Explore freely.</span>
            </h1>

            <p className="hero-fade-3" style={{ fontSize: '16px', color: 'rgba(255,255,255,0.75)', lineHeight: 1.7, marginBottom: '36px', maxWidth: '380px' }}>
              Secure smart lockers at railway stations, malls, and airports across India. Book in 30 seconds. Unlock with your phone.
            </p>

            <div className="hero-fade-4" style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '52px', flexWrap: 'wrap' }}>
              <Link href="/dashboard" style={{ display: 'inline-block', background: '#0071e3', color: '#fff', fontSize: '15px', fontWeight: 500, padding: '12px 26px', borderRadius: '980px', textDecoration: 'none', boxShadow: '0 0 20px rgba(0,113,227,0.35)' }}>
                Find a locker
              </Link>
              <a href="#how-it-works" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'rgba(255,255,255,0.75)', fontSize: '15px', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.12)', padding: '12px 22px', borderRadius: '980px' }}>
                How it works
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2.5 7h9M8 3.5l3.5 3.5L8 10.5" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </a>
            </div>

            <div className="hero-fade-4" style={{ display: 'flex', gap: '40px', flexWrap: 'wrap', paddingTop: '28px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              {[
                { value: '500+', label: 'Lockers' },
                { value: '10+', label: 'Stations' },
                { value: '₹20', label: 'Per hour' },
                { value: '24/7', label: 'Available' },
              ].map((s) => (
                <div key={s.label}>
                  <div style={{ fontSize: '24px', fontWeight: 600, color: '#ffffff', letterSpacing: '-0.5px', fontFamily: 'var(--font-serif)' }}>{s.value}</div>
                  <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', marginTop: '2px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-fade-5" style={{ position: 'relative', height: '460px', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(41,151,255,0.15)', background: 'rgba(0,0,0,0.5)', boxShadow: '0 0 0 1px rgba(41,151,255,0.06), inset 0 0 40px rgba(41,151,255,0.03)' }}>
            {[
              { top: 0, left: 0, borderTop: '1.5px solid rgba(41,151,255,0.5)', borderLeft: '1.5px solid rgba(41,151,255,0.5)' },
              { top: 0, right: 0, borderTop: '1.5px solid rgba(41,151,255,0.5)', borderRight: '1.5px solid rgba(41,151,255,0.5)' },
              { bottom: 0, left: 0, borderBottom: '1.5px solid rgba(41,151,255,0.5)', borderLeft: '1.5px solid rgba(41,151,255,0.5)' },
              { bottom: 0, right: 0, borderBottom: '1.5px solid rgba(41,151,255,0.5)', borderRight: '1.5px solid rgba(41,151,255,0.5)' },
            ].map((style, i) => (
              <div key={i} style={{ position: 'absolute', width: '16px', height: '16px', zIndex: 2, ...style }} />
            ))}

            <NetworkCanvas />

            <div style={{ position: 'absolute', top: '14px', left: '50%', transform: 'translateX(-50%)', zIndex: 3, whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: '10px', fontWeight: 600, color: 'rgba(41,151,255,0.7)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>MLock Network · India</span>
            </div>

            <div style={{ position: 'absolute', bottom: '12px', right: '12px', display: 'flex', alignItems: 'center', gap: '5px', background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(41,151,255,0.15)', borderRadius: '980px', padding: '4px 10px', zIndex: 3 }}>
              <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#30d158', display: 'inline-block', boxShadow: '0 0 5px rgba(48,209,88,0.7)' }} />
              <span style={{ fontSize: '10px', fontWeight: 500, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.03em' }}>All systems operational</span>
            </div>

            <div style={{ position: 'absolute', bottom: '12px', left: '14px', zIndex: 3 }}>
              <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.25)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Active stations</div>
              <div style={{ fontSize: '20px', fontWeight: 600, color: '#2997ff', letterSpacing: '-0.3px', lineHeight: 1.2 }}>15</div>
            </div>
          </div>

        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '60px', background: 'linear-gradient(to bottom, transparent, #ffffff)', pointerEvents: 'none' }} />
    </section>
  );
}
