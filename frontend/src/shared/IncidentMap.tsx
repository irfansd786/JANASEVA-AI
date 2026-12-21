import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Layers, MapPin, WifiOff } from 'lucide-react';
import type { Complaint, PriorityLevel } from '@/types';
import { CATEGORY_MAP } from '@/demo/departments';
import { AP_BOUNDS as AP_FIT_BOUNDS, getApBorderGeoJson, getApMaskGeoJson } from '@/shared/apBoundary';
import { cn } from '@/utils/cn';

const PRIORITY_COLOR: Record<PriorityLevel, string> = {
  CRITICAL: '#DC2626',
  HIGH: '#D97706',
  MEDIUM: '#2563EB',
  LOW: '#176B43',
};

interface IncidentMapProps {
  complaints: Complaint[];
  heightClass?: string;
  selectedCenter?: { lat: number; lng: number };
  selectedAreaName?: string | null;
  pickMode?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  onSelectComplaint?: (complaint: Complaint) => void;
  onSelectCluster?: (areaName: string, items: Complaint[], mode: 'cluster' | 'heatmap') => void;
  showHeatmapToggle?: boolean;
}

// Bounding box roughly covering Andhra Pradesh for resilient offline SVG projection
const AP_BOUNDS = {
  minLat: 12.6,
  maxLat: 19.2,
  minLng: 76.7,
  maxLng: 84.8,
};

function projectToSvg(lat: number, lng: number) {
  const x = ((lng - AP_BOUNDS.minLng) / (AP_BOUNDS.maxLng - AP_BOUNDS.minLng)) * 600;
  const y = (1 - (lat - AP_BOUNDS.minLat) / (AP_BOUNDS.maxLat - AP_BOUNDS.minLat)) * 420;
  return { x: Math.max(24, Math.min(576, x)), y: Math.max(24, Math.min(396, y)) };
}

export function IncidentMap({
  complaints,
  heightClass = 'h-[360px]',
  selectedCenter,
  selectedAreaName,
  pickMode = false,
  onPickLocation,
  onSelectComplaint,
  onSelectCluster,
  showHeatmapToggle = false,
}: IncidentMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [tileFailed, setTileFailed] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [viewMode, setViewMode] = useState<'clusters' | 'heatmap'>('clusters');
  const [activeFallback, setActiveFallback] = useState<Complaint | null>(null);

  const cityClusters = useMemo(() => {
    const map = new Map<string, { name: string; lat: number; lng: number; count: number; critical: number; items: Complaint[] }>();
    for (const c of complaints) {
      const k = c.location.district;
      const existing = map.get(k);
      if (existing) {
        existing.count += 1;
        if (c.priority === 'CRITICAL') existing.critical += 1;
        existing.items.push(c);
      } else {
        map.set(k, {
          name: k,
          lat: c.location.lat,
          lng: c.location.lng,
          count: 1,
          critical: c.priority === 'CRITICAL' ? 1 : 0,
          items: [c],
        });
      }
    }
    return [...map.values()];
  }, [complaints]);

  useEffect(() => {
    if (tileFailed || !containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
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
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: selectedCenter ? [selectedCenter.lng, selectedCenter.lat] : [80.648, 15.9129],
      zoom: selectedCenter ? 13 : 5.5,
      minZoom: 4,
      maxZoom: 19,
      maxBounds: [
        [73.5, 10.5],
        [88.0, 21.5],
      ],
      attributionControl: { compact: true },
    });

    if (!selectedCenter) {
      map.fitBounds(AP_FIT_BOUNDS, { padding: 28, duration: 0 });
    }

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
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

    let errorCount = 0;
    map.on('error', () => {
      errorCount += 1;
      if (errorCount >= 3) {
        setTileFailed(true);
      }
    });

    if (pickMode && onPickLocation) {
      map.on('click', (e) => {
        onPickLocation(Math.round(e.lngLat.lat * 10000) / 10000, Math.round(e.lngLat.lng * 10000) / 10000);
      });
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tileFailed, pickMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || tileFailed) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (selectedCenter) {
      const pinEl = document.createElement('div');
      pinEl.className = 'flex h-8 w-8 items-center justify-center rounded-full bg-[#176B43] text-white shadow-lg ring-4 ring-white';
      pinEl.innerHTML = '●';
      const marker = new maplibregl.Marker({ element: pinEl })
        .setLngLat([selectedCenter.lng, selectedCenter.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }

    if (viewMode === 'heatmap') {
      for (const cl of cityClusters) {
        const isSelected = selectedAreaName === cl.name;
        const size = Math.min(96, Math.max(44, 28 + cl.count * 3.5));
        const el = document.createElement('button');
        el.type = 'button';
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.borderRadius = '9999px';
        el.style.border = isSelected ? '3px solid #176B43' : 'none';
        el.style.boxShadow = isSelected ? '0 0 0 6px rgba(23,107,67,0.22)' : 'none';
        el.style.background =
          cl.critical >= 3
            ? 'radial-gradient(circle, rgba(220,38,38,0.75) 0%, rgba(217,119,6,0.34) 60%, rgba(217,119,6,0) 100%)'
            : 'radial-gradient(circle, rgba(217,119,6,0.70) 0%, rgba(23,107,67,0.30) 65%, rgba(23,107,67,0) 100%)';
        el.style.pointerEvents = 'auto';
        el.style.cursor = 'pointer';
        el.setAttribute('aria-label', `${cl.name}: ${cl.count} incidents hotspot`);
        el.title = `${cl.name}: ${cl.count} incidents`;
        el.onclick = (e) => {
          e.stopPropagation();
          onSelectCluster?.(cl.name, cl.items, 'heatmap');
          if (!onSelectCluster && onSelectComplaint && cl.items[0]) onSelectComplaint(cl.items[0]);
        };
        markersRef.current.push(new maplibregl.Marker({ element: el }).setLngLat([cl.lng, cl.lat]).addTo(map));
      }
      return;
    }

    // Show individual pins when <= 45 items, otherwise district clusters
    if (complaints.length > 45) {
      for (const cl of cityClusters) {
        const isSelected = selectedAreaName === cl.name;
        const el = document.createElement('button');
        el.type = 'button';
        const color = cl.count >= 16 ? '#DC2626' : cl.count >= 10 ? '#D97706' : '#176B43';
        el.style.cssText = `background:${color};color:#fff;font-weight:700;border:3px solid ${isSelected ? '#172033' : '#fff'};box-shadow:${isSelected ? '0 0 0 5px rgba(23,107,67,0.35), 0 4px 14px rgba(0,0,0,0.3)' : '0 3px 10px rgba(0,0,0,0.22)'};border-radius:999px;min-width:${isSelected ? '46px' : '40px'};height:${isSelected ? '46px' : '40px'};padding:0 10px;font-size:13px;cursor:pointer;transition:transform 0.15s ease;`;
        el.textContent = String(cl.count);
        el.setAttribute('aria-label', `${cl.name} cluster with ${cl.count} complaints`);
        el.title = `${cl.name} (${cl.count} complaints) — click to view details below`;
        el.onclick = (e) => {
          e.stopPropagation();
          onSelectCluster?.(cl.name, cl.items, 'cluster');
          if (!onSelectCluster && onSelectComplaint && cl.items[0]) onSelectComplaint(cl.items[0]);
        };
        markersRef.current.push(new maplibregl.Marker({ element: el }).setLngLat([cl.lng, cl.lat]).addTo(map));
      }
    } else {
      for (const c of complaints) {
        const el = document.createElement('button');
        el.type = 'button';
        const color = PRIORITY_COLOR[c.priority];
        el.style.cssText = `width:18px;height:18px;border-radius:999px;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);cursor:pointer;`;
        el.setAttribute('aria-label', `${c.id}: ${c.title}`);
        el.onclick = (e) => {
          e.stopPropagation();
          onSelectComplaint?.(c);
        };
        const popup = new maplibregl.Popup({ offset: 14 }).setHTML(
          `<div style="max-width:220px"><strong style="font-size:13px">${c.id} · ${CATEGORY_MAP[c.category].shortLabel}</strong><p style="font-size:12px;color:#475569;margin:4px 0 0">${c.title}</p><p style="font-size:11px;color:#64748B;margin:4px 0 0">${c.location.villageOrWard}, ${c.location.district}</p></div>`,
        );
        markersRef.current.push(new maplibregl.Marker({ element: el }).setLngLat([c.location.lng, c.location.lat]).setPopup(popup).addTo(map));
      }
    }
  }, [complaints, cityClusters, selectedCenter, selectedAreaName, tileFailed, viewMode, onSelectComplaint, onSelectCluster]);

  return (
    <div className={cn('relative w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#EDF3EF]', heightClass)}>
      {showHeatmapToggle && (
        <div className="absolute left-3 top-3 z-10 inline-flex rounded-xl border border-[#E2E8F0] bg-white/95 p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode('clusters')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
              viewMode === 'clusters' ? 'bg-[#176B43] text-white' : 'text-[#475569] hover:bg-[#F7F9F8]',
            )}
          >
            Clusters
          </button>
          <button
            type="button"
            onClick={() => setViewMode('heatmap')}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
              viewMode === 'heatmap' ? 'bg-[#176B43] text-white' : 'text-[#475569] hover:bg-[#F7F9F8]',
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            Heatmap
          </button>
        </div>
      )}

      {!tileFailed ? (
        <div ref={containerRef} className="h-full w-full" />
      ) : (
        <div className="relative flex h-full w-full flex-col bg-[#EDF5F0]">
          <div className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#E2E8F0] px-3 py-1 text-[11px] font-semibold text-[#475569]">
            <WifiOff className="h-3.5 w-3.5 text-amber-600" />
            Offline Andhra Pradesh Schematic Map
          </div>
          <svg
            viewBox="0 0 600 420"
            className="h-full w-full"
            role="img"
            aria-label="Andhra Pradesh demonstration incident map"
            onClick={(e) => {
              if (!pickMode || !onPickLocation) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const rx = (e.clientX - rect.left) / rect.width;
              const ry = (e.clientY - rect.top) / rect.height;
              const lng = AP_BOUNDS.minLng + rx * (AP_BOUNDS.maxLng - AP_BOUNDS.minLng);
              const lat = AP_BOUNDS.maxLat - ry * (AP_BOUNDS.maxLat - AP_BOUNDS.minLat);
              onPickLocation(Math.round(lat * 10000) / 10000, Math.round(lng * 10000) / 10000);
            }}
          >
            {/* Subtle AP landmass silhouette */}
            <path
              d="M520 55 L465 95 L425 145 L385 182 L345 208 L305 232 L285 280 L250 328 L205 365 L155 375 L120 345 L105 295 L135 250 L185 210 L235 175 L295 148 L365 118 L435 80 Z"
              fill="#D9EFE2"
              stroke="#89C3A3"
              strokeWidth="2.5"
            />
            <text x="275" y="195" fill="#0E4F32" fontSize="14" fontWeight="700" opacity="0.55">
              ANDHRA PRADESH (DEMO)
            </text>
            {cityClusters.map((cl) => {
              const { x, y } = projectToSvg(cl.lat, cl.lng);
              const color = viewMode === 'heatmap' ? 'rgba(220,38,38,0.42)' : cl.count >= 16 ? '#DC2626' : cl.count >= 10 ? '#D97706' : '#176B43';
              const r = viewMode === 'heatmap' ? Math.min(48, 18 + cl.count * 1.8) : Math.min(26, 13 + cl.count * 0.65);
              return (
                <g
                  key={cl.name}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectCluster) {
                      onSelectCluster(cl.name, cl.items, viewMode === 'heatmap' ? 'heatmap' : 'cluster');
                    } else if (cl.items[0]) {
                      setActiveFallback(cl.items[0]);
                      onSelectComplaint?.(cl.items[0]);
                    }
                  }}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={r}
                    fill={color}
                    stroke={selectedAreaName === cl.name ? '#176B43' : viewMode === 'heatmap' ? 'none' : '#ffffff'}
                    strokeWidth={selectedAreaName === cl.name ? '4' : '2.5'}
                  />
                  <text x={x} y={y + 4} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                    {cl.count}
                  </text>
                  <text x={x} y={y + r + 13} textAnchor="middle" fill="#172033" fontSize="10" fontWeight="600">
                    {cl.name}
                  </text>
                </g>
              );
            })}
            {selectedCenter && (() => {
              const p = projectToSvg(selectedCenter.lat, selectedCenter.lng);
              return <circle cx={p.x} cy={p.y} r="9" fill="#2563EB" stroke="#fff" strokeWidth="3" />;
            })()}
          </svg>
          {activeFallback && (
            <div className="absolute bottom-3 left-3 max-w-xs rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-md">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0E4F32]">
                <MapPin className="h-3.5 w-3.5" />
                {activeFallback.id} · {activeFallback.location.district}
              </div>
              <p className="mt-1 text-xs text-[#475569] line-clamp-2">{activeFallback.title}</p>
            </div>
          )}
        </div>
      )}

      {/* Map legend (positioned bottom-left to avoid overlapping map attribution) */}
      <div className="absolute bottom-3 left-3 z-10 hidden sm:flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#475569] shadow-sm backdrop-blur-sm">
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Critical</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" /> High</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Medium</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#176B43]" /> Low</span>
      </div>
    </div>
  );
}
