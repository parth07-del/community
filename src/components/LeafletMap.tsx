import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { ComplaintStatus } from '../types';
import { formatDate, getStatusColorHex } from '../lib/utils';

export interface MapMarkerItem {
  id: string;
  title: string;
  category: string;
  locality: string;
  address?: string;
  latitude: number;
  longitude: number;
  status: ComplaintStatus;
  priority?: string;
  createdAt?: string;
  imageUrl?: string;
  isSample?: boolean;
}

interface LeafletMapProps {
  markers?: MapMarkerItem[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  pickMode?: boolean;
  pickedCoords?: [number, number] | null;
  onPickLocation?: (lat: number, lng: number) => void;
  onSelectMarker?: (id: string) => void;
  showHotspots?: boolean;
  className?: string;
}

function createPinIcon(color: string, isSelected = false): L.DivIcon {
  const size = isSelected ? 34 : 26;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="12" cy="9" r="3" fill="#FFFFFF"/>
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: 'cleancity-marker-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function LeafletMap({
  markers = [],
  center = [15.842, 74.509],
  zoom = 13,
  heightClass = 'h-[420px]',
  pickMode = false,
  pickedCoords = null,
  onPickLocation,
  onSelectMarker,
  showHotspots = false,
  className = '',
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const pickedMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (pickMode && onPickLocation) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onPickLocation(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      });
    }

    // Ensure proper layout when rendered inside flex/tab containers
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      pickedMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep click handler fresh in pickMode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.off('click');
    if (pickMode && onPickLocation) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onPickLocation(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      });
    }
  }, [pickMode, onPickLocation]);

  // Update center when explicitly changed (e.g., GPS capture or locality preset)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickedCoords) return;
    map.setView(pickedCoords, Math.max(map.getZoom(), 15), { animate: true });
  }, [pickedCoords]);

  // Render picked pin for Report Garbage form
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pickedMarkerRef.current) {
      pickedMarkerRef.current.remove();
      pickedMarkerRef.current = null;
    }
    if (pickedCoords) {
      pickedMarkerRef.current = L.marker(pickedCoords, {
        icon: createPinIcon('#15803D', true),
      })
        .addTo(map)
        .bindPopup(
          `<div style="padding:10px 12px;font-size:12px;color:#1E293B;">
            <div style="font-weight:600;margin-bottom:2px;">Selected Location</div>
            <div style="font-family:monospace;color:#475569;">${pickedCoords[0].toFixed(5)}, ${pickedCoords[1].toFixed(5)}</div>
          </div>`
        );
    }
  }, [pickedCoords]);

  // Render report markers & optional hotspot circles
  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    if (showHotspots && markers.length > 0) {
      const localityGroups = new Map<
        string,
        { latSum: number; lngSum: number; count: number; open: number }
      >();
      markers.forEach((m) => {
        const current = localityGroups.get(m.locality) || {
          latSum: 0,
          lngSum: 0,
          count: 0,
          open: 0,
        };
        current.latSum += m.latitude;
        current.lngSum += m.longitude;
        current.count += 1;
        if (m.status !== 'Resolved' && m.status !== 'Closed') {
          current.open += 1;
        }
        localityGroups.set(m.locality, current);
      });

      localityGroups.forEach((info, loc) => {
        if (info.count >= 2) {
          const avgLat = info.latSum / info.count;
          const avgLng = info.lngSum / info.count;
          const radius = 260 + info.open * 130;
          const color = info.open >= 2 ? '#DC2626' : '#EA580C';
          L.circle([avgLat, avgLng], {
            radius,
            color,
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.14,
          })
            .bindTooltip(`${escapeHtml(loc)} · ${info.count} reports (${info.open} open)`, {
              direction: 'top',
            })
            .addTo(group);
        }
      });
    }

    markers.forEach((m) => {
      const color = getStatusColorHex(m.status);
      const marker = L.marker([m.latitude, m.longitude], {
        icon: createPinIcon(color),
      });

      const safeTitle = escapeHtml(m.title);
      const safeCat = escapeHtml(m.category);
      const safeLoc = escapeHtml(m.locality);
      const safeStatus = escapeHtml(m.status);
      const safeId = escapeHtml(m.id);
      const safeDate = escapeHtml(formatDate(m.createdAt));

      const hasSafeImg =
        m.imageUrl &&
        (m.imageUrl.startsWith('/') ||
          m.imageUrl.startsWith('https://') ||
          m.imageUrl.startsWith('data:image/'));

      const popupHtml = `
        <div style="width:240px;font-family:'DM Sans',sans-serif;color:#1E293B;">
          ${
            hasSafeImg
              ? `<img src="${escapeHtml(m.imageUrl || '')}" alt="${safeTitle}" style="width:100%;height:110px;object-fit:cover;display:block;" />`
              : ''
          }
          <div style="padding:12px;">
            <div style="font-size:11px;font-family:'JetBrains Mono',monospace;color:#64748B;margin-bottom:4px;">${safeId}${m.isSample ? ' · Sample' : ''}</div>
            <div style="font-weight:600;font-size:13px;line-height:1.35;margin-bottom:6px;">${safeTitle}</div>
            <div style="font-size:12px;color:#475569;margin-bottom:4px;">${safeCat} · ${safeLoc}</div>
            <div style="font-size:12px;color:#64748B;margin-bottom:8px;">
              <span style="font-weight:600;color:${color};">${safeStatus}</span> · ${safeDate}
            </div>
            ${
              onSelectMarker
                ? `<button type="button" data-marker-id="${safeId}" style="width:100%;padding:7px 10px;background:#15803D;color:#FFFFFF;border:none;border-radius:7px;font-size:12px;font-weight:600;cursor:pointer;">View Details</button>`
                : ''
            }
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 260 });
      marker.on('popupopen', (e) => {
        if (!onSelectMarker) return;
        const popupEl = e.popup.getElement();
        const btn = popupEl?.querySelector<HTMLButtonElement>(`[data-marker-id="${m.id}"]`);
        if (btn) {
          btn.onclick = () => onSelectMarker(m.id);
        }
      });

      marker.addTo(group);
    });
  }, [markers, showHotspots, onSelectMarker]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${heightClass} ${className}`}
    >
      <div ref={containerRef} className="w-full h-full" />
      {pickMode && (
        <div className="pointer-events-none absolute top-3 left-3 right-3 z-[400] flex justify-center sm:justify-start">
          <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-[#1E293B] shadow-sm">
            Click anywhere on the map to pin the garbage location
          </div>
        </div>
      )}
    </div>
  );
}
