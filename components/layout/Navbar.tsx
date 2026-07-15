'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const navLinks = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      height: '52px',
      background: scrolled ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.4)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: scrolled ? '1px solid rgba(0,0,0,0.08)' : '1px solid rgba(255,255,255,0.06)',
      transition: 'all 0.4s ease',
    }}>
      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '7px', textDecoration: 'none' }}>
          <div style={{ width: '24px', height: '24px', background: '#0071e3', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: '11px' }}>M</span>
          </div>
          <span style={{ fontWeight: 600, fontSize: '15px', color: scrolled ? 'var(--black)' : '#ffffff' }}>MLock</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} style={{ fontSize: '13px', color: scrolled ? 'var(--black)' : 'rgba(255,255,255,0.7)', textDecoration: 'none', transition: 'color 0.2s' }}>
              {l.label}
            </a>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Link href="/auth/signin" style={{ fontSize: '13px', color: scrolled ? 'var(--black)' : 'rgba(255,255,255,0.7)', textDecoration: 'none', padding: '7px 14px', transition: 'color 0.2s' }}>
            Sign in
          </Link>
          <Link href="/dashboard" style={{ fontSize: '13px', fontWeight: 500, color: '#fff', background: '#0071e3', padding: '7px 16px', borderRadius: '980px', textDecoration: 'none' }}>
            Book a locker
          </Link>
        </div>

      </div>
    </nav>
  );
}
