'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, ChevronUp, Info, X, Loader2 } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { api } from '@/lib/api';

interface Locker {
  id: string;
  lockerNumber: string;
  status: 'available' | 'reserved' | 'occupied' | 'maintenance' | 'offline';
  size: 'small' | 'medium' | 'large';
  displayName: string;
  heightCm: number;
  widthCm: number;
  depthCm: number;
  maxWeightKg: number;
}

// Confirmed against real response from GET /api/v1/lockers?stationId=X —
// nested under data.lockers, camelCase fields, dimensions included per
// locker directly (no separate sizeSpecs lookup needed).
interface LockersResponse { data: { lockers: Locker[] } }

const SIZE_CONFIG = {
  small: { cellHeight: 72, bg: '#EFF6FF', doorBg: '#DBEAFE', handleColor: '#93C5FD', rowLabel: 'Small' },
  medium: { cellHeight: 100, bg: '#F0FDF4', doorBg: '#DCFCE7', handleColor: '#86EFAC', rowLabel: 'Medium' },
  large: { cellHeight: 140, bg: '#FFF7ED', doorBg: '#FED7AA', handleColor: '#FDBA74', rowLabel: 'Large' },
};
const STATUS_CONFIG = {
  available: { label: 'Free', labelColor: '#16a34a', labelBg: '#f0fdf4' },
  reserved: { label: 'Held', labelColor: '#854d0e', labelBg: '#fef9c3' },
  occupied: { label: 'In Use', labelColor: '#64748b', labelBg: '#f1f5f9' },
  maintenance: { label: 'Maint', labelColor: '#dc2626', labelBg: '#fef2f2' },
  offline: { label: 'Offline', labelColor: '#dc2626', labelBg: '#fef2f2' },
};
const SIZE_ORDER = { small: 1, medium: 2, large: 3 };

function LockerCell({ locker, selected, onClick }: { locker: Locker; selected: boolean; onClick: () => void }) {
  const sizeCfg = SIZE_CONFIG[locker.size];
  const statusCfg = STATUS_CONFIG[locker.status];
  const isAvail = locker.status === 'available';

  return (
    <button
      onClick={onClick}
      disabled={!isAvail}
      style={{
        flex: 1, height: sizeCfg.cellHeight, borderRadius: 8,
        background: selected ? '#0f172a' : sizeCfg.bg,
        opacity: isAvail ? 1 : 0.65,
        position: 'relative', border: 'none', padding: 1,
      }}
    >
      <div style={{
        height: '100%', borderRadius: 7, background: selected ? '#1e293b' : sizeCfg.doorBg,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6,
        border: '1px solid rgba(255,255,255,0.2)',
      }}>
        <div style={{ width: 20, height: 5, borderRadius: 3, background: selected ? '#22c55e' : sizeCfg.handleColor }} />
        <span style={{ fontSize: 15, fontWeight: 900, color: selected ? '#fff' : '#0f172a' }}>{locker.lockerNumber}</span>
        <span style={{ background: selected ? 'rgba(34,197,94,0.2)' : statusCfg.labelBg, color: selected ? '#22c55e' : statusCfg.labelColor, fontSize: 8, fontWeight: 800, padding: '2px 6px', borderRadius: 6 }}>
          {statusCfg.label}
        </span>
        {selected && (
          <div style={{ position: 'absolute', top: 4, right: 4, width: 14, height: 14, borderRadius: 7, background: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Check size={10} color="#fff" />
          </div>
        )}
      </div>
    </button>
  );
}

export function LockerPickerSheet({
  open, onOpenChange, stationName, stationId, token,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stationName: string;
  stationId: string;
  token?: string | null;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Locker | null>(null);
  const [showSizes, setShowSizes] = useState(false);

  const { data: lockers = [], isLoading, isError } = useQuery({
    queryKey: ['station-lockers', stationId],
    queryFn: async () => (await api.get<LockersResponse>(`/api/v1/lockers?stationId=${stationId}`, token!)).data.lockers,
    enabled: open && !!stationId && !!token,
  });

  const sizeGroups: Record<string, Locker[]> = {};
  lockers.forEach((l) => { (sizeGroups[l.size] ??= []).push(l); });
  const orderedSizes = Object.keys(sizeGroups).sort((a, b) => SIZE_ORDER[a as keyof typeof SIZE_ORDER] - SIZE_ORDER[b as keyof typeof SIZE_ORDER]);
  const availableCount = lockers.filter((l) => l.status === 'available').length;

  const handleContinue = () => {
    if (!selected) return;
    onOpenChange(false);
    router.push(`/booking/duration?stationId=${stationId}&lockerId=${selected.id}&lockerNumber=${selected.lockerNumber}&size=${selected.size}`);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" showCloseButton={false} className="rounded-t-[28px] bg-white border-0 max-h-[90vh]">
        <div style={{ maxWidth: 480, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
          <div style={{ width: 40, height: 4, background: '#e2e8f0', borderRadius: 2, margin: '10px auto 0' }} />

          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '14px 20px 6px' }}>
            <div>
              <SheetTitle className="text-xl font-extrabold text-[#0f172a]">Select a Locker</SheetTitle>
              <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>{stationName}</p>
            </div>
            <button onClick={() => onOpenChange(false)} style={{ width: 32, height: 32, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={18} color="#64748b" />
            </button>
          </div>

          {!isLoading && !isError && lockers.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px 12px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f0fdf4', border: '1px solid #86efac', color: '#16a34a', fontSize: 12, fontWeight: 700, padding: '5px 10px', borderRadius: 20 }}>
                <span style={{ width: 7, height: 7, borderRadius: 3.5, background: '#22c55e' }} />
                {availableCount}/{lockers.length} free
              </span>
              <div style={{ display: 'flex', gap: 10 }}>
                {[['#22c55e', 'Free'], ['#eab308', 'Held'], ['#94a3b8', 'In Use']].map(([color, label]) => (
                  <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#64748b', fontWeight: 500 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 4, background: color }} /> {label}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div style={{ overflowY: 'auto', padding: '0 16px' }}>
            {isLoading && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '48px 0' }}>
                <Loader2 size={24} color="#22c55e" className="animate-spin" />
                <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>Loading lockers...</span>
              </div>
            )}

            {isError && (
              <div style={{ textAlign: 'center', padding: '48px 0', fontSize: 13, color: '#dc2626', fontWeight: 600 }}>
                Could not load lockers. Please close and try again.
              </div>
            )}

            {!isLoading && !isError && lockers.length === 0 && (
              <div style={{ textAlign: 'center', padding: '48px 0', fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>
                No lockers found for this station.
              </div>
            )}

            {!isLoading && !isError && lockers.length > 0 && (
              <>
                <div style={{ border: '3px solid #1e293b', borderRadius: 12, overflow: 'hidden', background: '#0f172a' }}>
                  {orderedSizes.map((size, i) => {
                    const cfg = SIZE_CONFIG[size as keyof typeof SIZE_CONFIG];
                    const isLast = i === orderedSizes.length - 1;
                    return (
                      <div key={size} style={{ display: 'flex', borderBottom: isLast ? 'none' : '3px solid #1e293b' }}>
                        <div style={{ width: 28, minHeight: cfg.cellHeight, background: cfg.handleColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: 8, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 0.5, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>{cfg.rowLabel}</span>
                        </div>
                        <div style={{ flex: 1, display: 'flex', gap: 2, padding: 2 }}>
                          {sizeGroups[size].map((locker) => (
                            <LockerCell key={locker.id} locker={locker} selected={selected?.id === locker.id} onClick={() => setSelected((prev) => (prev?.id === locker.id ? null : locker))} />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  <div style={{ background: '#0f172a', padding: '6px 0', textAlign: 'center' }}>
                    <span style={{ fontSize: 9, fontWeight: 700, color: '#475569', letterSpacing: 3 }}>▬ FLOOR ▬</span>
                  </div>
                </div>

                <button onClick={() => setShowSizes(!showSizes)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 6, padding: '12px 4px', background: 'none', border: 'none' }}>
                  <Info size={15} color="#64748b" />
                  <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500, flex: 1, textAlign: 'left' }}>{showSizes ? 'Hide size details' : 'Know more about locker sizes'}</span>
                  {showSizes ? <ChevronUp size={13} color="#94a3b8" /> : <ChevronDown size={13} color="#94a3b8" />}
                </button>
                {showSizes && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 12 }}>
                    {Object.entries(SIZE_CONFIG).map(([size, cfg]) => {
                      const sample = sizeGroups[size]?.[0];
                      if (!sample) return null;
                      return (
                        <div key={size} style={{ borderLeft: `3px solid ${cfg.handleColor}`, paddingLeft: 12, paddingTop: 6, paddingBottom: 6, background: '#f8fafc', borderRadius: 8 }}>
                          <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{cfg.rowLabel}</p>
                          <p style={{ fontSize: 12, color: '#64748b' }}>{sample.heightCm} × {sample.widthCm} × {sample.depthCm} cm · Max {sample.maxWeightKg} kg</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {selected ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px 32px', borderTop: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 15, fontWeight: 900, color: '#fff' }}>{selected.lockerNumber}</span>
                </div>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{selected.displayName} Locker</p>
                  <p style={{ fontSize: 11, color: '#94a3b8' }}>Tap Continue to set duration</p>
                </div>
              </div>
              <button onClick={handleContinue} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#22c55e', color: '#fff', fontWeight: 700, fontSize: 15, padding: '14px 22px', borderRadius: 14, border: 'none' }}>
                Continue →
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '14px 20px 32px', borderTop: '1px solid #f1f5f9', fontSize: 13, color: '#94a3b8' }}>
              Tap a free locker to select it
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
