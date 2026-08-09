'use client';

import { forwardRef, useImperativeHandle, useRef, useCallback, useState, useEffect } from 'react';
import { Bookmark, Lock, Clock, ShieldCheck, ChevronRight } from 'lucide-react';
import type { NearbyStation } from '@/lib/types';

// Ported from mlock-mobile's components/map/StationCard.tsx:
//   export const CARD_WIDTH = width - 32;
//   export const CARD_MARGIN = 6;
// Mobile uses near-full screen width (just 32px total margin) so the card
// isn't a small fixed-size tile — it's nearly full-width with a small peek
// of the next card. On desktop we cap it (mobile never runs at desktop
// widths, so this cap is a reasonable addition, not a mobile-verified value)
// so the card doesn't stretch absurdly wide on a huge monitor.
const CARD_MARGIN = 6;
const MAX_CARD_WIDTH = 460;

export interface StationCarouselHandle {
  scrollToIndex: (index: number) => void;
}

interface Props {
  stations: NearbyStation[];
  savedIds: string[];
  selectedIndex: number;
  onSettle: (index: number) => void;
  onCardClick: (stationId: string) => void;
  onBookmark: (stationId: string, isSaved: boolean) => void;
}

function formatDist(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

export const StationCarousel = forwardRef<StationCarouselHandle, Props>(function StationCarousel(
  { stations, savedIds, selectedIndex, onSettle, onCardClick, onBookmark },
  ref
) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const settleTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cardWidth, setCardWidth] = useState(320); // sensible default before first measurement

  // Measures the real available width (mirrors RN's Dimensions.get('window').width)
  // and re-measures on resize, so the card genuinely fills the viewport like mobile.
  useEffect(() => {
    const measure = () => {
      const width = wrapperRef.current?.offsetWidth ?? window.innerWidth;
      setCardWidth(Math.min(width - 32, MAX_CARD_WIDTH));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const cardGap = CARD_MARGIN * 2;

  useImperativeHandle(ref, () => ({
    scrollToIndex: (index: number) => {
      const container = containerRef.current;
      if (!container) return;
      container.scrollTo({ left: index * (cardWidth + cardGap), behavior: 'smooth' });
    },
  }));

  const handleScroll = useCallback(() => {
    if (settleTimeout.current) clearTimeout(settleTimeout.current);
    settleTimeout.current = setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      const index = Math.round(container.scrollLeft / (cardWidth + cardGap));
      onSettle(Math.max(0, Math.min(index, stations.length - 1)));
    }, 120);
  }, [onSettle, stations.length, cardWidth, cardGap]);

  return (
    <div ref={wrapperRef} style={{ width: '100%' }}>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          display: 'flex', gap: cardGap, overflowX: 'auto', scrollSnapType: 'x mandatory',
          padding: `12px ${CARD_MARGIN + 10}px`, WebkitOverflowScrolling: 'touch',
        }}
        className="hide-scrollbar"
      >
        {stations.map((station, index) => {
          const available = parseInt(station.available_count, 10) > 0;
          const isSaved = savedIds.includes(station.id);
          const selected = index === selectedIndex;
          return (
            <div
              key={station.id}
              onClick={() => onCardClick(station.id)}
              style={{
                flex: `0 0 ${cardWidth}px`, scrollSnapAlign: 'start', cursor: 'pointer',
                background: '#fff', borderRadius: 20, overflow: 'hidden',
                border: `1px solid ${selected ? 'rgba(34,197,94,0.35)' : '#f1f5f9'}`,
                boxShadow: selected ? '0 6px 20px rgba(0,0,0,0.12)' : '0 4px 16px rgba(0,0,0,0.08)',
                transition: 'box-shadow 0.15s, border-color 0.15s',
              }}
            >
              <div style={{ padding: 16 }}>
                <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: available ? '#f0fdf4' : '#fef2f2', color: available ? '#16a34a' : '#dc2626', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 20 }}>
                        <span style={{ width: 5, height: 5, borderRadius: 3, background: available ? '#22c55e' : '#ef4444' }} />
                        {available ? 'Open' : 'Full'}
                      </span>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatDist(station.distance_meters)} away</span>
                    </div>
                    <p style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4, lineHeight: 1.3 }}>{station.name}</p>
                    <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.4 }}>{station.address_line1}{station.area ? `, ${station.area}` : ''}</p>
                    <p style={{ fontSize: 12, fontWeight: 700, color: available ? '#16a34a' : '#dc2626', marginTop: 6 }}>
                      {station.available_count}/{station.total_count} lockers available
                    </p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); onBookmark(station.id, isSaved); }}
                    style={{ width: 34, height: 34, borderRadius: 10, background: '#f8fafc', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                  >
                    <Bookmark size={16} color={isSaved ? '#22c55e' : '#94a3b8'} fill={isSaved ? '#22c55e' : 'none'} />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#64748b' }}>
                    <Lock size={13} /> {station.total_count} Lockers
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#64748b' }}>
                    <Clock size={13} /> 24/7 Access
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#64748b' }}>
                    <ShieldCheck size={13} /> Secure
                  </span>
                  <button style={{ marginLeft: 'auto', width: 34, height: 34, borderRadius: 10, background: '#0f172a', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ChevronRight size={16} color="#fff" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
