'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

/** One question that opens to show its answer when pressed. */
export function FAQItem({ q, a }: { readonly q: string; readonly a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid #f8fafc' }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(open === false)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 20px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}
      >
        <span style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{q}</span>
        <ChevronDown size={16} color="#94a3b8" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>
      {open && <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5, padding: '0 20px 16px' }}>{a}</p>}
    </div>
  );
}
