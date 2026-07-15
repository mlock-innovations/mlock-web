'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Navigation, Bookmark, Lock, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { SearchBar } from '@/components/dashboard/SearchBar';
import { FilterSheet, DEFAULT_FILTER, type FilterState } from '@/components/dashboard/FilterSheet';
import { StationMapView, type StationMapViewHandle } from '@/components/dashboard/StationMapView';
import { StationCarousel, type StationCarouselHandle } from '@/components/dashboard/StationCarousel';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import type { NearbyStation } from '@/lib/types';

// Fallback center point when browser geolocation is denied/unavailable.
// Matches mobile's DEFAULT_REGION in HomeMapScreen.tsx exactly, so the
// seeded test station (Indore) still shows up either way.
const DEFAULT_COORDS = { lat: 22.7196, lng: 75.8577 };

interface NearbyStationsResponse { data: NearbyStation[] }
interface SavedStationIdsResponse { data: { id: string }[] }

function formatDist(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

export default function HomePage() {
  const router = useRouter();
  const { token, ready } = useAuth();
  const queryClient = useQueryClient();

  const [filterOpen, setFilterOpen] = useState(false);
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER);
  const [searchFocused, setSearchFocused] = useState(false);
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const mapRef = useRef<StationMapViewHandle>(null);
  const carouselRef = useRef<StationCarouselHandle>(null);

  // Request browser geolocation once on mount. Silently falls back to
  // DEFAULT_COORDS on denial, timeout, or if the API is unsupported —
  // no error shown to the user, matching the "just use a sane default"
  // approach agreed on for this pass.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => { /* denied or unavailable — keep DEFAULT_COORDS */ },
      { timeout: 8000 }
    );
  }, []);

  const { data: stations = [], isLoading } = useQuery({
    queryKey: ['stations-nearby', coords.lat, coords.lng, filter.radiusKm],
    queryFn: async () =>
      (await api.get<NearbyStationsResponse>(
        `/api/v1/stations/search/nearby?lat=${coords.lat}&lng=${coords.lng}&radius=${filter.radiusKm * 1000}`,
        token!
      )).data,
    enabled: ready && !!token,
    staleTime: 30000,
  });

  const { data: savedIds = [] } = useQuery({
    queryKey: ['saved-station-ids'],
    queryFn: async () => {
      const res = await api.get<SavedStationIdsResponse>('/api/v1/stations/saved', token!);
      return res.data.map((s) => s.id);
    },
    enabled: ready && !!token,
  });

  const toggleSaveMutation = useMutation({
    mutationFn: async ({ stationId, isSaved }: { stationId: string; isSaved: boolean }) => {
      if (isSaved) {
        await api.delete(`/api/v1/stations/saved/${stationId}`, token!);
      } else {
        await api.post(`/api/v1/stations/saved/${stationId}`, {}, token!);
      }
    },
    onMutate: async ({ stationId, isSaved }) => {
      await queryClient.cancelQueries({ queryKey: ['saved-station-ids'] });
      const previous = queryClient.getQueryData<string[]>(['saved-station-ids']) ?? [];
      const updated = isSaved ? previous.filter((id) => id !== stationId) : [...previous, stationId];
      queryClient.setQueryData(['saved-station-ids'], updated);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['saved-station-ids'], context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-station-ids'] });
    },
  });

  // Client-side filtering. availableOnly and indoorOnly map to real fields.
  // "sizes" is NOT applied — this endpoint has no per-size breakdown, only
  // aggregate available_count/total_count. Flagged in chat, not silently
  // dropped: the FilterSheet UI still lets the user pick sizes, but it has
  // no effect on these results yet.
  const filteredStations = stations.filter((s) => {
    if (filter.availableOnly && parseInt(s.available_count, 10) <= 0) return false;
    if (filter.indoorOnly && !s.is_indoor) return false;
    return true;
  });

  // Assumes the backend returns nearby results sorted by distance, so the
  // first entry is the nearest. Not explicitly confirmed from the response
  // itself — worth a quick sanity check against real data once this is live.
  const nearest = filteredStations[0];
  const isSaved = nearest ? savedIds.includes(nearest.id) : false;

  // Marker tap: pan the map (mobile's focusStation) and scroll the carousel
  // to match — mirrors HomeMapScreen.tsx's handleMarkerPress exactly.
  const handleMarkerClick = (index: number) => {
    setSelectedIndex(index);
    const station = filteredStations[index];
    if (station) mapRef.current?.panTo(station.latitude, station.longitude);
    carouselRef.current?.scrollToIndex(index);
  };

  // Carousel settle (debounced scroll-end): pan the map to follow —
  // mirrors mobile's handleCardScroll + focusStation.
  const handleCarouselSettle = (index: number) => {
    if (index === selectedIndex) return;
    setSelectedIndex(index);
    const station = filteredStations[index];
    if (station) mapRef.current?.panTo(station.latitude, station.longitude);
  };

  const handleMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const newCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setCoords(newCoords);
      mapRef.current?.panTo(newCoords.lat, newCoords.lng, 13);
    });
  };

  return (
    <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        <StationMapView
          ref={mapRef}
          stations={filteredStations}
          selectedIndex={selectedIndex}
          onMarkerClick={handleMarkerClick}
          userLocation={coords}
        />
      </div>

      <SearchBar onFilterPress={() => setFilterOpen(true)} onFocusChange={setSearchFocused} token={token} />

      {!searchFocused && filteredStations.length > 0 && (
        <>
          <div style={{ position: 'absolute', left: 16, bottom: 216, zIndex: 10 }}>
            <span style={{ background: '#fff', fontSize: 13, fontWeight: 600, color: '#0f172a', padding: '8px 14px', borderRadius: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
              {filteredStations.length} station{filteredStations.length === 1 ? '' : 's'} nearby
            </span>
          </div>
          <button
            onClick={handleMyLocation}
            style={{ position: 'absolute', right: 16, bottom: 216, width: 48, height: 48, borderRadius: 24, background: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', zIndex: 10 }}
          >
            <Navigation size={19} color="#0f172a" />
          </button>

          <div className="bottom-24 md:bottom-2" style={{ position: 'absolute', left: 0, right: 0, zIndex: 10 }}>
            <StationCarousel
              ref={carouselRef}
              stations={filteredStations}
              savedIds={savedIds}
              selectedIndex={selectedIndex}
              onSettle={handleCarouselSettle}
              onCardClick={(stationId) => router.push(`/station/${stationId}`)}
              onBookmark={(stationId, isSaved) => toggleSaveMutation.mutate({ stationId, isSaved })}
            />
          </div>
        </>
      )}

      {!searchFocused && !isLoading && filteredStations.length === 0 && (
        <div className="bottom-24 md:bottom-4" style={{ position: 'absolute', left: 16, right: 16, zIndex: 10, textAlign: 'center' }}>
          <span style={{ background: '#fff', fontSize: 13, fontWeight: 600, color: '#64748b', padding: '10px 16px', borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.08)', display: 'inline-block' }}>
            No stations found within {filter.radiusKm} km
          </span>
        </div>
      )}

      <FilterSheet open={filterOpen} onOpenChange={setFilterOpen} filter={filter} onApply={setFilter} />
    </div>
  );
}
