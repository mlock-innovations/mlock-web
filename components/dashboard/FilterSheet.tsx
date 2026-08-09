'use client';

import { useState } from 'react';
import { CheckCircle2, Building2 } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';

export interface FilterState {
  availableOnly: boolean;
  indoorOnly: boolean;
  sizes: ('small' | 'medium' | 'large')[];
  radiusKm: 1 | 5 | 10 | 50;
}

export const DEFAULT_FILTER: FilterState = { availableOnly: false, indoorOnly: false, sizes: [], radiusKm: 50 };

const RADIUS_OPTIONS: FilterState['radiusKm'][] = [1, 5, 10, 50];
const SIZE_OPTIONS: { key: 'small' | 'medium' | 'large'; label: string; icon: string; desc: string }[] = [
  { key: 'small', label: 'Small', icon: '🎒', desc: 'Backpack, handbag' },
  { key: 'medium', label: 'Medium', icon: '🧳', desc: 'Cabin baggage' },
  { key: 'large', label: 'Large', icon: '🛄', desc: 'Check-in luggage' },
];

export function FilterSheet({
  open, onOpenChange, filter, onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filter: FilterState;
  onApply: (filter: FilterState) => void;
}) {
  const [local, setLocal] = useState<FilterState>(filter);

  const toggleSize = (size: 'small' | 'medium' | 'large') => {
    setLocal(prev => ({ ...prev, sizes: prev.sizes.includes(size) ? prev.sizes.filter(s => s !== size) : [...prev.sizes, size] }));
  };
  const handleReset = () => setLocal(DEFAULT_FILTER);
  const handleApply = () => { onApply(local); onOpenChange(false); };
  const activeCount = [local.availableOnly, local.indoorOnly, local.sizes.length > 0, local.radiusKm !== 50].filter(Boolean).length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="rounded-t-[28px] bg-white border-0 shadow-[0_-8px_40px_rgba(0,0,0,0.18)]"
      >
        <div style={{ maxWidth: 480, margin: '0 auto', padding: '10px 20px 32px', width: '100%' }}>
          {/* Drag handle */}
          <div style={{ width: 40, height: 4, background: '#e2e8f0', borderRadius: 2, margin: '0 auto 20px' }} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <SheetTitle className="text-[19px] font-extrabold text-[#0f172a] tracking-tight">Filter Stations</SheetTitle>
            <button
              onClick={handleReset}
              className="text-sm font-bold text-[#ef4444] hover:text-[#dc2626] transition-colors"
            >
              Reset all
            </button>
          </div>

          <p className="text-[11px] font-bold text-[#94a3b8] uppercase tracking-widest mb-3">Availability</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
            {[
              { key: 'availableOnly' as const, icon: CheckCircle2, iconBg: '#f0fdf4', iconColor: '#16a34a', label: 'Available only', sub: 'Hide fully occupied stations' },
              { key: 'indoorOnly' as const, icon: Building2, iconBg: '#eff6ff', iconColor: '#2563eb', label: 'Indoor only', sub: 'Covered and sheltered stations' },
            ].map(({ key, icon: Icon, iconBg, iconColor, label, sub }) => (
              <button
                key={key}
                onClick={() => setLocal(prev => ({ ...prev, [key]: !prev[key] }))}
                className="transition-all duration-150"
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 16px', borderRadius: 18,
                  background: local[key] ? '#f0fdf4' : '#f8fafc',
                  border: `1.5px solid ${local[key] ? '#86efac' : '#f1f5f9'}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={18} color={iconColor} />
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{label}</p>
                    <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 1 }}>{sub}</p>
                  </div>
                </div>
                <div style={{ width: 22, height: 22, borderRadius: 7, border: '2px solid', borderColor: local[key] ? '#22c55e' : '#e2e8f0', background: local[key] ? '#22c55e' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.15s' }}>
                  {local[key] && <span style={{ color: '#fff', fontSize: 12, fontWeight: 700 }}>✓</span>}
                </div>
              </button>
            ))}
          </div>

          <p className="text-[11px] font-bold text-[#94a3b8] uppercase tracking-widest mb-3">Locker Size</p>
          <div style={{ display: 'flex', gap: 10, marginBottom: 28 }}>
            {SIZE_OPTIONS.map(({ key, label, icon, desc }) => {
              const active = local.sizes.includes(key);
              return (
                <button
                  key={key}
                  onClick={() => toggleSize(key)}
                  className="transition-all duration-150 hover:-translate-y-0.5"
                  style={{
                    flex: 1, padding: '16px 8px', borderRadius: 18,
                    background: active ? '#f0fdf4' : '#f8fafc',
                    border: `2px solid ${active ? '#22c55e' : '#f1f5f9'}`,
                    boxShadow: active ? '0 2px 8px rgba(34,197,94,0.15)' : 'none',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
                  }}
                >
                  <span style={{ fontSize: 26 }}>{icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: active ? '#16a34a' : '#0f172a' }}>{label}</span>
                  <span style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center', lineHeight: 1.3 }}>{desc}</span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] font-bold text-[#94a3b8] uppercase tracking-widest mb-3">Search Radius</p>
          <div style={{ display: 'flex', gap: 10, marginBottom: 28 }}>
            {RADIUS_OPTIONS.map(km => (
              <button
                key={km}
                onClick={() => setLocal(prev => ({ ...prev, radiusKm: km }))}
                className="transition-all duration-150"
                style={{
                  flex: 1, padding: '13px 0', borderRadius: 14,
                  background: local.radiusKm === km ? '#0f172a' : '#f8fafc',
                  border: `1.5px solid ${local.radiusKm === km ? '#0f172a' : '#f1f5f9'}`,
                  fontSize: 13, fontWeight: 700,
                  color: local.radiusKm === km ? '#fff' : '#64748b',
                }}
              >
                {km} km
              </button>
            ))}
          </div>

          <button
            onClick={handleApply}
            className="transition-all duration-150 hover:bg-[#1e293b] active:scale-[0.98]"
            style={{
              width: '100%', background: '#0f172a', color: '#fff', padding: '17px',
              borderRadius: 18, fontSize: 16, fontWeight: 800, border: 'none',
              boxShadow: '0 4px 14px rgba(15,23,42,0.25)',
            }}
          >
            Apply Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
