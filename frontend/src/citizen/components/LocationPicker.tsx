import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Crosshair, Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { AP_BOUNDS, getApBorderGeoJson, getApMaskGeoJson } from '@/shared/apBoundary';
import type { GeoLocation } from '@/types';

interface LocationPickerProps {
  value: Partial<GeoLocation>;
  onChange: (next: Partial<GeoLocation>) => void;
  error?: string | null;
  fieldErrors?: Record<string, string>;
}

interface NominatimAddress {
  house_number?: string;
  building?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  residential?: string;
  hamlet?: string;
  locality?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  city_district?: string;
  subdistrict?: string;
  county?: string;
  state_district?: string;
  district?: string;
  state?: string;
  postcode?: string;
  country?: string;
}

interface SearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

/** Readings above this threshold are almost certainly coarse ISP/network guesses, not GPS. */
const COARSE_ACCURACY_METERS = 1000;

async function reverseGeocode(lat: number, lng: number): Promise<Partial<GeoLocation> | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`,
      { headers: { Accept: 'application/json' } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string; address?: NominatimAddress };
    const addr = data.address ?? {};
    return {
      lat: Math.round(lat * 100000) / 100000,
      lng: Math.round(lng * 100000) / 100000,
      houseNumber: addr.house_number || addr.building || '',
      street: addr.road || '',
      locality: addr.neighbourhood || addr.suburb || addr.residential || addr.locality || '',
      villageOrWard: addr.village || addr.hamlet || addr.town || addr.city || addr.municipality || '',
      mandal: addr.subdistrict || addr.city_district || addr.county || '',
      district: addr.state_district || addr.district || '',
      state: addr.state || '',
      pinCode: addr.postcode || '',
      country: addr.country || '',
      formattedAddress: data.display_name || '',
    };
  } catch {
    return null;
  }
}

async function searchPlaces(query: string): Promise<SearchResult[]> {
  try {
    // Bias results toward Andhra Pradesh, India
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&viewbox=76.7,19.2,84.8,12.5&bounded=0&q=${encodeURIComponent(query)}`,
      { headers: { Accept: 'application/json' } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as SearchResult[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function forwardGeocode(query: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`,
      { headers: { Accept: 'application/json' } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    if (!data[0]) return null;
    return {
      lat: Math.round(Number(data[0].lat) * 100000) / 100000,
      lng: Math.round(Number(data[0].lon) * 100000) / 100000,
    };
  } catch {
    return null;
  }
}

export function LocationPicker({ value, onChange, error, fieldErrors = {} }: LocationPickerProps) {
  const { t } = useTranslation();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  const [detecting, setDetecting] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchTouched, setSearchTouched] = useState(false);
  const lastForwardQueryRef = useRef('');
  const watchIdRef = useRef<number | null>(null);
  const watchTimerRef = useRef<number | null>(null);

  const hasCoords =
    typeof value.lat === 'number' &&
    typeof value.lng === 'number' &&
    (value.lat !== 0 || value.lng !== 0);

  const isCoarseGps =
    value.source === 'gps' &&
    typeof value.accuracyMeters === 'number' &&
    value.accuracyMeters > COARSE_ACCURACY_METERS;

  const stopGeoWatch = () => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      try {
        navigator.geolocation.clearWatch(watchIdRef.current);
      } catch {
        // ignore
      }
      watchIdRef.current = null;
    }
    if (watchTimerRef.current !== null) {
      window.clearTimeout(watchTimerRef.current);
      watchTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopGeoWatch();
  }, []);

  // Automatically locate & show map when the citizen types address details manually
  useEffect(() => {
    const parts = [
      value.street?.trim(),
      value.locality?.trim(),
      value.villageOrWard?.trim(),
      value.district?.trim(),
      value.state?.trim(),
      value.pinCode?.trim(),
      value.country?.trim(),
    ].filter(Boolean) as string[];
    if (parts.length < 2) return;
    if (value.source === 'gps' || value.source === 'map') return;
    const q = parts.join(', ');
    if (q === lastForwardQueryRef.current) return;

    const timer = window.setTimeout(async () => {
      lastForwardQueryRef.current = q;
      setGeocoding(true);
      const found = await forwardGeocode(q);
      setGeocoding(false);
      if (found) {
        onChangeRef.current({
          ...valueRef.current,
          lat: found.lat,
          lng: found.lng,
          source: 'manual',
        });
      }
    }, 900);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.street, value.locality, value.villageOrWard, value.district, value.state, value.pinCode, value.country]);

  const applyReverseGeocode = async (lat: number, lng: number, source: GeoLocation['source'], accuracy?: number) => {
    setGeocoding(true);
    setLocError(null);
    const nextAccuracy = source === 'gps' ? accuracy : undefined;
    // Immediately update coordinates so map and inputs stay synchronized
    onChangeRef.current({
      ...valueRef.current,
      lat: Math.round(lat * 100000) / 100000,
      lng: Math.round(lng * 100000) / 100000,
      accuracyMeters: nextAccuracy,
      source,
    });

    const resolved = await reverseGeocode(lat, lng);
    setGeocoding(false);
    if (resolved) {
      onChangeRef.current({
        ...valueRef.current,
        ...resolved,
        accuracyMeters: nextAccuracy,
        source,
      });
    } else {
      setLocError(
        t('location.geocodeFailed', 'Coordinates detected, but address lookup is unavailable right now. Please enter the address details manually.'),
      );
    }
  };

  const handlePlaceSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchTouched(true);
    const results = await searchPlaces(q);
    setSearching(false);
    setSearchResults(results);
    // If there is a single clear match, select it immediately
    if (results.length === 1) {
      await handleSelectSearchResult(results[0]);
    }
  };

  const handleSelectSearchResult = async (item: SearchResult) => {
    stopGeoWatch();
    setDetecting(false);
    setSearchResults([]);
    setSearchTouched(false);
    setSearchQuery(item.display_name);
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      await applyReverseGeocode(lat, lng, 'map');
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;
    const initialCenter: [number, number] = hasCoords ? [value.lng!, value.lat!] : [80.648, 15.9129];
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }],
      },
      center: initialCenter,
      zoom: hasCoords ? 16 : 5.5,
      minZoom: 4,
      maxZoom: 19,
      maxBounds: [
        [73.5, 10.5],
        [88.0, 21.5],
      ],
      attributionControl: { compact: true },
    });

    if (!hasCoords) {
      map.fitBounds(AP_BOUNDS, { padding: 28, duration: 0 });
    }

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('load', () => {
      map.addSource('ap-mask', { type: 'geojson', data: getApMaskGeoJson() });
      map.addLayer({
        id: 'ap-mask-fill',
        type: 'fill',
        source: 'ap-mask',
        paint: {
          'fill-color': '#FFFFFF',
          'fill-opacity': 0.96,
        },
      });
      map.addSource('ap-border', { type: 'geojson', data: getApBorderGeoJson() });
      map.addLayer({
        id: 'ap-border-line',
        type: 'line',
        source: 'ap-border',
        paint: {
          'line-color': '#176B43',
          'line-width': 2,
          'line-opacity': 0.85,
        },
      });
      setMapReady(true);
    });
    map.on('click', (e) => {
      applyReverseGeocode(e.lngLat.lat, e.lngLat.lng, 'map');
    });

    mapRef.current = map;
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize marker & accuracy circle with coordinates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasCoords) return;

    const lngLat: [number, number] = [value.lng!, value.lat!];
    if (!markerRef.current) {
      const marker = new maplibregl.Marker({ color: '#176B43', draggable: true })
        .setLngLat(lngLat)
        .addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLngLat();
        applyReverseGeocode(pos.lat, pos.lng, 'map');
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat(lngLat);
    }

    const targetZoom =
      value.source === 'gps' && typeof value.accuracyMeters === 'number' && value.accuracyMeters > 5000
        ? 10
        : Math.max(map.getZoom(), 15);
    map.flyTo({ center: lngLat, zoom: targetZoom, duration: 550 });

    if (mapReady) {
      const showCircle =
        value.source === 'gps' &&
        typeof value.accuracyMeters === 'number' &&
        value.accuracyMeters > 0 &&
        value.accuracyMeters <= COARSE_ACCURACY_METERS;
      const existing = map.getSource('gps-accuracy') as maplibregl.GeoJSONSource | undefined;

      if (showCircle) {
        const radiusMeters = Math.max(10, value.accuracyMeters!);
        const steps = 36;
        const coords: Array<[number, number]> = [];
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const dLat = (radiusMeters / 111320) * Math.sin(angle);
          const dLng = (radiusMeters / (111320 * Math.cos((value.lat! * Math.PI) / 180))) * Math.cos(angle);
          coords.push([value.lng! + dLng, value.lat! + dLat]);
        }
        const geojson = {
          type: 'Feature' as const,
          geometry: { type: 'Polygon' as const, coordinates: [coords] },
          properties: {},
        };
        if (existing) {
          existing.setData(geojson);
        } else {
          map.addSource('gps-accuracy', { type: 'geojson', data: geojson });
          map.addLayer({
            id: 'gps-accuracy-fill',
            type: 'fill',
            source: 'gps-accuracy',
            paint: { 'fill-color': '#176B43', 'fill-opacity': 0.14 },
          });
          map.addLayer({
            id: 'gps-accuracy-line',
            type: 'line',
            source: 'gps-accuracy',
            paint: { 'line-color': '#176B43', 'line-width': 1.5, 'line-opacity': 0.5 },
          });
        }
      } else if (existing) {
        existing.setData({ type: 'FeatureCollection', features: [] });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.lat, value.lng, value.accuracyMeters, value.source, mapReady, hasCoords]);

  const handleUseCurrentLocation = () => {
    setLocError(null);
    stopGeoWatch();
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocError(t('location.failed', 'Could not detect your location. Please search your area or select the spot on the map.'));
      return;
    }
    setDetecting(true);

    let bestPos: GeolocationPosition | null = null;
    let settled = false;

    const finalize = async (pos: GeolocationPosition) => {
      if (settled) return;
      settled = true;
      stopGeoWatch();
      setDetecting(false);
      await applyReverseGeocode(
        pos.coords.latitude,
        pos.coords.longitude,
        'gps',
        Math.round(pos.coords.accuracy),
      );
    };

    const fail = (geoErr?: GeolocationPositionError) => {
      if (settled) return;
      if (bestPos) {
        void finalize(bestPos);
        return;
      }
      settled = true;
      stopGeoWatch();
      setDetecting(false);
      if (geoErr?.code === 1) {
        setLocError(t('location.permissionDenied', 'Location permission was denied. Please allow location access and retry, or search your area / select the spot on the map.'));
      } else if (geoErr?.code === 3) {
        setLocError(t('location.timeout', 'Location request timed out. Please retry, search your area, or click on the map.'));
      } else {
        setLocError(t('location.failed', 'Could not detect your current physical location. Please retry, search your area, or click on the map.'));
      }
    };

    // Wait briefly for a better GPS/Wi-Fi reading if the browser first gives a coarse IP estimate
    watchTimerRef.current = window.setTimeout(() => {
      if (bestPos) {
        void finalize(bestPos);
      } else {
        fail();
      }
    }, 6000);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
          bestPos = pos;
        }
        // Accept immediately once we get a reasonably accurate fix
        if (pos.coords.accuracy <= 100) {
          void finalize(pos);
        }
      },
      (geoErr) => {
        fail(geoErr);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const handleRecenter = () => {
    if (mapRef.current && hasCoords) {
      mapRef.current.flyTo({ center: [value.lng!, value.lat!], zoom: 16 });
    }
  };

  const field = (key: keyof GeoLocation, label: string, required = true, placeholder = '') => {
    const errMsg = fieldErrors[key];
    return (
      <label className="block text-xs font-semibold text-[#334155]">
        <span>
          {label}
          {required ? (
            <span className="ml-0.5 text-[#DC2626]">*</span>
          ) : (
            <span className="ml-1 font-normal text-[#94A3B8]">({t('common.optional', 'Optional')})</span>
          )}
        </span>
        <input
          type="text"
          value={(value[key] as string) ?? ''}
          onChange={(e) => onChange({ ...value, [key]: e.target.value, source: 'manual' })}
          placeholder={placeholder}
          aria-invalid={Boolean(errMsg)}
          className={`mt-1 h-10 w-full rounded-xl border px-3 text-sm font-normal text-[#172033] focus:outline-none ${
            errMsg
              ? 'border-2 border-[#DC2626] bg-red-50/50 focus:border-[#DC2626]'
              : 'border-[#CBD5E1] bg-white focus:border-[#176B43]'
          }`}
        />
        {errMsg && <span className="mt-0.5 block text-[11px] font-semibold text-[#DC2626]">{errMsg}</span>}
      </label>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-[#172033]">
            <MapPin className="h-5 w-5 text-[#176B43]" />
            {t('location.sectionTitle', 'Problem Location')}
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {t('location.sectionHint', 'Your current location may differ from the problem location. Please verify or adjust before submitting.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={detecting}
            onClick={handleUseCurrentLocation}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#176B43] px-4 py-2 text-sm font-bold text-white hover:bg-[#0E4F32] disabled:opacity-60"
          >
            {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
            {detecting ? t('location.detecting', 'Detecting your location...') : t('location.useCurrent', 'Use Current Location')}
          </button>
          {hasCoords && (
            <button
              type="button"
              onClick={handleRecenter}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-bold text-[#172033] hover:bg-[#F7F9F8]"
            >
              <Crosshair className="h-4 w-4 text-[#176B43]" />
              {t('location.recenter', 'Recenter Map')}
            </button>
          )}
        </div>
      </div>

      {locError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
          <span>{locError}</span>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={detecting}
            className="shrink-0 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            {t('common.retry', 'Retry')}
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Search Village / Town / Landmark */}
      <div className="relative">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchTouched(false);
                if (!e.target.value.trim()) setSearchResults([]);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handlePlaceSearch();
                }
              }}
              placeholder={t('location.searchPlaceholder', 'Search village, town, area or landmark (e.g. Coringa, Kakinada)')}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white pl-9 pr-9 text-sm text-[#172033] focus:border-[#176B43] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                  setSearchTouched(false);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handlePlaceSearch()}
            disabled={searching || !searchQuery.trim()}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[#176B43] bg-[#E8F5ED] px-4 text-sm font-bold text-[#0E4F32] hover:bg-[#d5ecdf] disabled:opacity-50"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {t('common.search', 'Search')}
          </button>
        </div>

        {searchResults.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white shadow-lg">
            {searchResults.map((item) => (
              <li key={item.place_id}>
                <button
                  type="button"
                  onClick={() => void handleSelectSearchResult(item)}
                  className="flex w-full items-start gap-2 border-b border-[#F1F5F9] px-3.5 py-2.5 text-left text-xs text-[#172033] last:border-b-0 hover:bg-[#E8F5ED]"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176B43]" />
                  <span>{item.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {searchTouched && !searching && searchResults.length === 0 && (
          <p className="mt-1 text-xs text-amber-800">
            No matching place found. Try spelling variations (for example, &ldquo;Coringa, Kakinada&rdquo;) or click directly on the map.
          </p>
        )}
      </div>

      {/* Coarse network/ISP geolocation warning */}
      {isCoarseGps && (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950">
          Your browser returned an <strong>approximate network location</strong> (accuracy ~{Math.round(value.accuracyMeters! / 1000)} km), not exact GPS. Devices without GPS often show your ISP&rsquo;s city instead of your actual town. Please search your village/town above (e.g. <em>Coringa, Kakinada</em>), click on the map, or drag the green pin to set the exact location.
        </div>
      )}

      {/* Location source distinction badge */}
      {hasCoords && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-bold ${
            isCoarseGps
              ? 'bg-amber-100 text-amber-900'
              : value.source === 'gps'
                ? 'bg-[#E8F5ED] text-[#0E4F32]'
                : 'bg-slate-100 text-slate-700'
          }`}>
            <LocateFixed className="h-3 w-3" />
            {isCoarseGps
              ? `Approximate Network Location (~${Math.round(value.accuracyMeters! / 1000)} km)`
              : value.source === 'gps'
                ? 'Current Device Location (GPS)'
                : value.source === 'map'
                  ? 'Selected Problem Location (Map Pin)'
                  : 'Manual Problem Location'}
          </span>
          <span className="text-[#64748B]">
            Profile address is not used as your current location.
          </span>
        </div>
      )}

      {/* Interactive Map */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#EDF3EF]">
        <div ref={mapContainerRef} className="h-[260px] w-full sm:h-[300px]" />
        {geocoding && (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#0E4F32] shadow">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Fetching address...
          </div>
        )}
        {hasCoords && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-white px-3 py-2 text-[11px] text-[#475569]">
            <span>
              <strong>Lat/Lng:</strong> {value.lat!.toFixed(5)}, {value.lng!.toFixed(5)}
              {typeof value.accuracyMeters === 'number' && ` · ${t('location.accuracy', { meters: value.accuracyMeters })}`}
            </span>
            <span>{t('location.mapHint', 'Click on the map or drag the marker to adjust.')}</span>
          </div>
        )}
      </div>

      {/* Address Inputs populated strictly from detected values or manual input */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {field('houseNumber', t('location.houseNumber', 'House / Building No.'), false)}
        {field('street', t('location.street', 'Street / Road'), true)}
        {field('locality', t('location.locality', 'Locality / Area'), true)}
        {field('villageOrWard', t('location.villageOrWard', 'Village / Town / City'), true)}
        {field('mandal', t('location.mandal', 'Mandal / Sub-district'), true)}
        {field('district', t('location.district', 'District'), true)}
        {field('state', t('location.state', 'State'), true)}
        {field('pinCode', t('location.pinCode', 'PIN Code'), true)}
        {field('country', t('location.country', 'Country'), true)}
      </div>
      {field('landmark', t('location.landmark', 'Nearby Landmark'), false)}
    </div>
  );
}
