'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { GoogleMap, useJsApiLoader, OverlayView, Polyline } from '@react-google-maps/api';
import { Lock } from 'lucide-react';

const mapContainerStyle = { width: '100%', height: '100%' };

interface Props {
  stationLat: number;
  stationLng: number;
  stationName: string;
}

function StationPin() {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: 16, background: '#16a34a',
      border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
    }}>
      <Lock size={14} color="#fff" />
    </div>
  );
}

function UserDot() {
  return (
    <div style={{
      width: 16, height: 16, borderRadius: 8, background: '#2563eb',
      border: '3px solid #fff', boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
    }} />
  );
}

export function ActiveBookingMap({ stationLat, stationLng }: Props) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
    id: 'google-map-script',
  });

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const hasFitBounds = useRef(false);

  // Live location tracking (watchPosition, not a one-time getCurrentPosition) so the
  // route line updates as the user actually moves toward the station — matches mobile's
  // showsUserLocation, which is a continuously-updating dot, not a single snapshot.
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserLocation(null),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);
  const onUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  // Fit both the station and the user's location in view — once. After that, the user
  // can pan/zoom freely without the map snapping back on every location update.
  useEffect(() => {
    if (!mapRef.current || !userLocation || hasFitBounds.current) return;
    const map = mapRef.current;
    const bounds = new google.maps.LatLngBounds();
    bounds.extend({ lat: stationLat, lng: stationLng });
    bounds.extend(userLocation);
    map.fitBounds(bounds, 80);
    hasFitBounds.current = true;

    // fitBounds can zoom out arbitrarily far if the reported location is inaccurate —
    // common on desktop browsers with no GPS hardware, which fall back to IP-based
    // location that can be tens of kilometers off. Cap how far out it's allowed to go
    // so the map stays a useful local view even when that happens (weak signal, VPN,
    // corporate network geolocation, etc. can cause the same thing for real users too).
    google.maps.event.addListenerOnce(map, 'idle', () => {
      const zoom = map.getZoom();
      if (zoom !== undefined && zoom < 13) {
        map.setZoom(13);
        map.panTo({ lat: stationLat, lng: stationLng });
      }
    });
  }, [userLocation, stationLat, stationLng]);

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

  // Dashed-line effect — Google Maps JS API has no native "dashed" stroke option.
  // Standard technique: an invisible base stroke (strokeOpacity: 0) with a small line
  // symbol repeated along it at a fixed pixel interval. Visual spacing/look should be
  // checked live — not something to trust blind from code alone.
  const dashedLineSymbol = {
    path: 'M 0,-1 0,1',
    strokeOpacity: 1,
    scale: 3,
  };

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={{ lat: stationLat, lng: stationLng }}
      zoom={15}
      onLoad={onLoad}
      onUnmount={onUnmount}
      options={{ disableDefaultUI: true, zoomControl: false, gestureHandling: 'greedy' }}
    >
      <OverlayView
        position={{ lat: stationLat, lng: stationLng }}
        mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
        getPixelPositionOffset={(width, height) => ({ x: -width / 2, y: -height / 2 })}
      >
        <StationPin />
      </OverlayView>

      {userLocation && (
        <>
          <OverlayView
            position={userLocation}
            mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            getPixelPositionOffset={(width, height) => ({ x: -width / 2, y: -height / 2 })}
          >
            <UserDot />
          </OverlayView>
          <Polyline
            path={[userLocation, { lat: stationLat, lng: stationLng }]}
            options={{
              strokeOpacity: 0,
              strokeColor: '#22c55e',
              icons: [{ icon: dashedLineSymbol, offset: '0', repeat: '16px' }],
            }}
          />
        </>
      )}
    </GoogleMap>
  );
}
