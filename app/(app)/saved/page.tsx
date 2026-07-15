'use client';

import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, MapPin, ArrowRight, Lock, Sun, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';

// Confirmed against mlock-mobile's SavedStationsScreen.tsx SavedStation interface
interface SavedStation {
  id: string;
  name: string;
  address_line1: string;
  area: string | null;
  city: string;
  state: string;
  is_indoor: boolean;
  available_count: string;
  total_count: string;
  operating_hours: Record<string, { open: string; close: string }>;
}
interface SavedStationsResponse { data: SavedStation[] }

// Ported exactly from mobile's isOpenNow in SavedStationsScreen.tsx —
// Monday-first day array, different indexing convention than Station
// Detail's page, kept as-is to match the real source rather than
// "unifying" the two independently.
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
function isOpenNow(hours: Record<string, { open: string; close: string }>): boolean {
  const now = new Date();
  const day = DAYS[now.getDay() === 0 ? 6 : now.getDay() - 1];
  const todayHours = hours[day];
  if (!todayHours) return false;
  const [openH, openM] = todayHours.open.split(':').map(Number);
  const [closeH, closeM] = todayHours.close.split(':').map(Number);
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const openMins = openH * 60 + openM;
  const closeMins = closeH * 60 + closeM;
  if (closeMins === 23 * 60 + 59) return currentMins >= openMins;
  return currentMins >= openMins && currentMins <= closeMins;
}

export default function SavedPage() {
  const router = useRouter();
  const { token, ready } = useAuth();
  const queryClient = useQueryClient();

  const { data: stations = [], isLoading } = useQuery({
    queryKey: ['saved-stations'],
    queryFn: async () => (await api.get<SavedStationsResponse>('/api/v1/stations/saved', token!)).data,
    enabled: ready && !!token,
  });

  const unsaveMutation = useMutation({
    mutationFn: async (stationId: string) => {
      await api.delete(`/api/v1/stations/saved/${stationId}`, token!);
    },
    onMutate: async (stationId) => {
      await queryClient.cancelQueries({ queryKey: ['saved-stations'] });
      const previous = queryClient.getQueryData<SavedStation[]>(['saved-stations']) ?? [];
      queryClient.setQueryData(['saved-stations'], previous.filter((s) => s.id !== stationId));
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['saved-stations'], context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-stations'] });
      void queryClient.invalidateQueries({ queryKey: ['saved-station-ids'] });
    },
  });

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <Loader2 size={24} color="#94a3b8" className="animate-spin" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Saved Stations</h1>
          {stations.length > 0 && (
            <span style={{ background: '#0f172a', color: '#fff', fontSize: 13, fontWeight: 700, padding: '3px 10px', borderRadius: 12 }}>
              {stations.length}
            </span>
          )}
        </div>

        {stations.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '64px 20px' }}>
            <div style={{ width: 80, height: 80, borderRadius: 24, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Bookmark size={40} color="#cbd5e1" />
            </div>
            <p style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>No saved stations</p>
            <p style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.5 }}>Stations you save will appear here for quick access</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            {stations.map((station) => {
              const available = parseInt(station.available_count, 10) > 0;
              const isOpen = isOpenNow(station.operating_hours);
              return (
                <div
                  key={station.id}
                  onClick={() => router.push(`/station/${station.id}`)}
                  style={{ background: '#fff', borderRadius: 20, padding: 20, border: '1px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, background: available ? '#f0fdf4' : '#fef2f2', color: available ? '#16a34a' : '#dc2626', fontSize: 12, fontWeight: 700, padding: '5px 10px', borderRadius: 20 }}>
                        <span style={{ width: 6, height: 6, borderRadius: 3, background: available ? '#22c55e' : '#ef4444' }} />
                        {available ? 'Available' : 'Full'}
                      </span>
                      <span style={{ background: isOpen ? '#f0fdf4' : '#f8fafc', color: isOpen ? '#16a34a' : '#94a3b8', fontSize: 12, fontWeight: 600, padding: '5px 10px', borderRadius: 20 }}>
                        {isOpen ? 'Open Now' : 'Closed'}
                      </span>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); unsaveMutation.mutate(station.id); }}
                      style={{ width: 36, height: 36, borderRadius: 10, background: '#f0fdf4', border: '1px solid #86efac', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                    >
                      <Bookmark size={18} color="#22c55e" fill="#22c55e" />
                    </button>
                  </div>

                  <p style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>{station.name}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 16 }}>
                    <MapPin size={13} color="#94a3b8" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: '#94a3b8' }}>
                      {station.address_line1}{station.area ? `, ${station.area}` : ''} · {station.city}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingTop: 14, borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 700, color: available ? '#16a34a' : '#94a3b8' }}>
                      <Lock size={14} /> {station.available_count}/{station.total_count} lockers
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 600, color: '#64748b' }}>
                      <Sun size={14} /> {station.is_indoor ? 'Indoor' : 'Outdoor'}
                    </span>
                    <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                      View <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
