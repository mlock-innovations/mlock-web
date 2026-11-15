import type { ReactNode } from 'react';

/** A titled white card that groups related rows on the Profile page. */
export function Section({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <p style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
      <div style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>{children}</div>
    </div>
  );
}
