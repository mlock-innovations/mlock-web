'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowLeft, XCircle, SlidersHorizontal, Lock, ChevronRight, Info, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { NearbyStation } from '@/lib/types';

interface SearchResponse { data: NearbyStation[] }

export function SearchBar({
  onFilterPress, onFocusChange, token,
}: {
  onFilterPress: () => void;
  onFocusChange: (focused: boolean) => void;
  token?: string | null;
}) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<NearbyStation[]>([]);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleFocus = () => { setFocused(true); onFocusChange(true); };
  const handleClear = () => { setText(''); setResults([]); setFocused(false); onFocusChange(false); };

  const handleChangeText = (value: string) => {
    setText(value);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (value.trim().length < 2) { setResults([]); setIsSearching(false); return; }
    if (!token) return;
    setIsSearching(true);
    searchTimeout.current = setTimeout(async () => {
      try {
        const res = await api.get<SearchResponse>(`/api/v1/stations/search/by-name?q=${encodeURIComponent(value.trim())}`, token);
        setResults(res.data);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 400);
  };

  const handleSelect = (station: NearbyStation) => {
    handleClear();
    router.push(`/station/${station.id}`);
  };

  return (
    <div style={{ position: 'absolute', top: 16, left: 16, right: 16, maxWidth: 480, zIndex: 20 }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <div style={{
          flex: 1, background: '#fff', borderRadius: 16, padding: '13px 16px',
          display: 'flex', alignItems: 'center', gap: 10,
          boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
          border: `1.5px solid ${focused ? '#22c55e' : 'transparent'}`,
        }}>
          {focused ? (
            <button onClick={handleClear}><ArrowLeft size={18} color="#0f172a" /></button>
          ) : (
            <Search size={17} color="#94a3b8" />
          )}
          <input
            value={text}
            onChange={(e) => handleChangeText(e.target.value)}
            onFocus={handleFocus}
            placeholder="Search station or area..."
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, fontWeight: 500, color: '#0f172a', background: 'transparent' }}
          />
          {isSearching && <Loader2 size={16} color="#94a3b8" className="animate-spin" />}
          {!isSearching && text.length > 0 && (
            <button onClick={handleClear}><XCircle size={18} color="#94a3b8" /></button>
          )}
        </div>
        {!focused && (
          <button onClick={onFilterPress} style={{ width: 48, height: 48, borderRadius: 16, background: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', flexShrink: 0 }}>
            <SlidersHorizontal size={18} color="#0f172a" />
          </button>
        )}
      </div>

      {focused && (
        <div style={{ marginTop: 10, background: '#fff', borderRadius: 16, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', overflow: 'hidden' }}>
          {text.trim().length < 2 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
              <Info size={14} color="#94a3b8" />
              <span style={{ fontSize: 13, color: '#94a3b8' }}>Type at least 2 characters to search</span>
            </div>
          ) : results.length === 0 && !isSearching ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
              <Search size={16} color="#94a3b8" />
              <span style={{ fontSize: 13, color: '#94a3b8' }}>No stations found for &quot;{text}&quot;</span>
            </div>
          ) : (
            results.map((s) => (
              <button key={s.id} onClick={() => handleSelect(s)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderBottom: '1px solid #f1f5f9', textAlign: 'left' }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Lock size={14} color="#22c55e" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</p>
                  <p style={{ fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.address_line1}, {s.city}</p>
                </div>
                <ChevronRight size={14} color="#94a3b8" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
