'use client';

import { GoogleMap, OverlayView, useJsApiLoader } from '@react-google-maps/api';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoLocate, IoLockClosed, IoScanOutline } from 'react-icons/io5';

export interface LatLng {
  readonly lat: number;
  readonly lng: number;
}

interface BookingMapProps {
  /** The station, or null when its position is not known (the map then shows an empty grey area). */
  station: LatLng | null;
  /** How much of the map's bottom edge the sheet covers, so the station is kept in the visible part. */
  bottomInsetPx: number;
}

const FILL = { width: '100%', height: '100%' };
const EDGE_PX = 60;
const TOP_EDGE_PX = 80;
const EXTRA_BOTTOM_PX = 40;
const DASHED_LINE = {
  strokeOpacity: 0,
  icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3, strokeColor: '#22c55e' }, offset: '0', repeat: '12px' }],
};

function centreOffset(width: number, height: number): { x: number; y: number } {
  return { x: -width / 2, y: -height / 2 };
}

const FLOATING_BUTTON =
  'flex size-10 cursor-pointer items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.12)]';

/** The map behind the sheet: the station pin, the person's own position, a dashed line between them, and two buttons. */
export function BookingMap({ station: stationProp, bottomInsetPx }: BookingMapProps) {
  const { t } = useTranslation();
  // One stable object per position: a new object on every render would make the map re-centre itself each time.
  const lat = stationProp?.lat;
  const lng = stationProp?.lng;
  const station = useMemo<LatLng | null>(() => (lat === undefined || lng === undefined ? null : { lat, lng }), [lat, lng]);
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '', id: 'google-map-script' });
  const [me, setMe] = useState<LatLng | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const meRef = useRef<LatLng | null>(null);
  const lineRef = useRef<google.maps.Polyline | null>(null);

  // Follow the person while the page is open, so the line to the station keeps up as they walk.
  useEffect(() => {
    if (!('geolocation' in navigator)) return undefined;
    const id = navigator.geolocation.watchPosition(
      (position) => setMe({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => setMe(null),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 10_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  useEffect(() => {
    meRef.current = me;
  }, [me]);

  const hasMe = me !== null;

  // The dashed line is one Polyline made by hand: created once per map, only its path changes, and it is removed
  // with the map. The map library's own <Polyline> left an old copy behind when the person's position changed.
  useEffect(() => {
    if (map === null) return undefined;
    const line = new google.maps.Polyline({ ...DASHED_LINE, map, clickable: false });
    lineRef.current = line;
    return () => {
      line.setMap(null);
      lineRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    lineRef.current?.setPath(me !== null && station !== null ? [me, station] : []);
  }, [map, me, station]);

  const showBoth = useCallback((): void => {
    const here = meRef.current;
    if (map === null || station === null) return;
    if (here === null) {
      map.setCenter(station);
      map.panBy(0, bottomInsetPx / 2);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    bounds.extend(station);
    bounds.extend(here);
    map.fitBounds(bounds, { top: TOP_EDGE_PX, right: EDGE_PX, bottom: bottomInsetPx + EXTRA_BOTTOM_PX, left: EDGE_PX });
  }, [map, station, bottomInsetPx]);

  // Frame the station (and the person, once known) whenever the sheet settles or the first fix arrives; not on
  // every step of a walk, which would pull the map back while the person is looking around.
  useEffect(() => {
    showBoth();
  }, [showBoth, hasMe]);

  const locateMe = (): void => {
    const here = meRef.current;
    if (map === null || here === null) return;
    map.panTo(here);
    map.setZoom(17);
  };

  return (
    <div className="absolute inset-0 bg-slate-100">
      {isLoaded && station !== null ? (
        <GoogleMap
          mapContainerStyle={FILL}
          center={station}
          zoom={16}
          onLoad={setMap}
          onUnmount={() => setMap(null)}
          options={{ disableDefaultUI: true, clickableIcons: false, gestureHandling: 'greedy' }}
        >
          <OverlayView position={station} mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET} getPixelPositionOffset={centreOffset}>
            <div className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-green-600 shadow-[0_2px_6px_rgba(0,0,0,0.25)]">
              <IoLockClosed size={14} color="#ffffff" aria-hidden="true" />
            </div>
          </OverlayView>
          {me !== null && (
            <OverlayView position={me} mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET} getPixelPositionOffset={centreOffset}>
              <div className="size-4 rounded-full border-[3px] border-white bg-blue-600 shadow-[0_2px_6px_rgba(0,0,0,0.3)]" />
            </OverlayView>
          )}
        </GoogleMap>
      ) : (
        <div className="size-full" aria-hidden="true" />
      )}
      <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex items-start justify-center">
        <div className="flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3.5 py-[9px] shadow-[0_2px_6px_rgba(0,0,0,0.15)]">
          <span className="size-[7px] rounded-full bg-green-500" aria-hidden="true" />
          <span className="text-[12.5px] font-extrabold text-white">{t('bookings.activeBooking')}</span>
        </div>
        <div className="pointer-events-auto absolute right-0 top-0 flex gap-2.5">
          {me !== null && station !== null && (
            <button type="button" className={FLOATING_BUTTON} onClick={showBoth} aria-label={t('bookings.mapFitBoth')}>
              <IoScanOutline size={19} color="#0f172a" aria-hidden="true" />
            </button>
          )}
          {me !== null && (
            <button type="button" className={FLOATING_BUTTON} onClick={locateMe} aria-label={t('bookings.mapLocateMe')}>
              <IoLocate size={20} color="#0f172a" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
