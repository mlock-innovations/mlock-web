'use client';

import { forwardRef, useImperativeHandle, useRef, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, OverlayView } from '@react-google-maps/api';
import { Lock } from 'lucide-react';
import type { NearbyStation } from '@/lib/types';

// Ported from mlock-mobile's DEFAULT_REGION in HomeMapScreen.tsx.
// latitudeDelta 0.05 approximates to roughly zoom 13 on Google's web API —
// there's no exact 1:1 conversion between react-native-maps' delta system
// and Google Maps JS zoom levels, so this is a visual approximation, not
// a precise port.
const DEFAULT_CENTER = { lat: 22.7196, lng: 75.8577 };
const DEFAULT_ZOOM = 13;
const FOCUSED_ZOOM = 15; // approximates mobile's focusStation latitudeDelta: 0.035

const mapContainerStyle = { width: '100%', height: '100%' };

export interface StationMapViewHandle {
  panTo: (lat: number, lng: number, zoom?: number) => void;
}

interface Props {
  stations: NearbyStation[];
  selectedIndex: number;
  onMarkerClick: (index: number) => void;
  userLocation?: { lat: number; lng: number } | null;
}

// Recreates mlock-mobile's StationMarker.tsx exactly: colored circle
// (green if available, red if full) with a lock icon, plus a CSS-drawn
// pointer triangle underneath — sized up when selected.
function MarkerPin({ available, selected }: { available: boolean; selected: boolean }) {
  const bg = available ? '#16a34a' : '#dc2626';
  const size = selected ? 50 : 40;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
      <div style={{
        width: size, height: size, borderRadius: size / 2, background: bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: `${selected ? 3 : 2}px solid #fff`,
        boxShadow: selected ? '0 4px 12px rgba(0,0,0,0.35)' : '0 2px 6px rgba(0,0,0,0.25)',
      }}>
        <Lock size={selected ? 20 : 16} color="#fff" />
      </div>
      <div style={{
        width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent',
        borderTop: `7px solid ${bg}`, marginTop: -1,
      }} />
    </div>
  );
}

function UserLocationDot() {
  return (
    <div style={{
      width: 16, height: 16, borderRadius: 8, background: '#2563eb',
      border: '3px solid #fff', boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
    }} />
  );
}

export const StationMapView = forwardRef<StationMapViewHandle, Props>(function StationMapView(
  { stations, selectedIndex, onMarkerClick, userLocation },
  ref
) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
    id: 'google-map-script',
  });

  const mapRef = useRef<google.maps.Map | null>(null);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);
  const onUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  useImperativeHandle(ref, () => ({
    panTo: (lat: number, lng: number, zoom = FOCUSED_ZOOM) => {
      if (!mapRef.current) return;
      mapRef.current.panTo({ lat, lng });
      mapRef.current.setZoom(zoom);
    },
  }));

  if (loadError) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9' }}>
        <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>Map failed to load.</span>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9' }}>
        <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>Loading map...</span>
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      onLoad={onLoad}
      onUnmount={onUnmount}
      options={{
        disableDefaultUI: true,
        zoomControl: false,
        gestureHandling: 'greedy',
      }}
    >
      {userLocation && (
        <OverlayView
          position={userLocation}
          mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
          getPixelPositionOffset={(width, height) => ({ x: -width / 2, y: -height / 2 })}
        >
          <UserLocationDot />
        </OverlayView>
      )}
      {stations.map((station, index) => (
        <OverlayView
          key={station.id}
          position={{ lat: station.latitude, lng: station.longitude }}
          mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
          getPixelPositionOffset={(width, height) => ({ x: -width / 2, y: -height })}
        >
          <div onClick={() => onMarkerClick(index)}>
            <MarkerPin available={parseInt(station.available_count, 10) > 0} selected={selectedIndex === index} />
          </div>
        </OverlayView>
      ))}
    </GoogleMap>
  );
});
