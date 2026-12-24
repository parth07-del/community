import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, MapPin, Navigation } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { DashboardLayout } from '../components/DashboardLayout';
import { LeafletMap } from '../components/LeafletMap';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useApp } from '../contexts/AppContext';
import {
  BELAGAVI_LOCALITIES,
  COMPLAINT_STATUSES,
  WASTE_CATEGORIES,
  type ComplaintStatus,
  type PublicReport,
} from '../types';
import { formatDate, getStatusColorHex, getStatusTextClass } from '../lib/utils';

export function NearbyMapView({ embeddedInCitizen = false }: { embeddedInCitizen?: boolean }) {
  const { publicReports, authMode } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [localityFilter, setLocalityFilter] = useState<string>('ALL');
  const [selected, setSelected] = useState<PublicReport | null>(null);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [gpsMessage, setGpsMessage] = useState('');

  const filtered = useMemo(() => {
    return publicReports.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
      if (localityFilter !== 'ALL' && r.locality !== localityFilter) return false;
      return true;
    });
  }, [publicReports, statusFilter, categoryFilter, localityFilter]);

  const markers = useMemo(
    () =>
      filtered.map((r) => ({
        id: r.complaintId,
        title: r.title,
        category: r.category,
        locality: r.locality,
        address: r.address,
        latitude: r.latitude,
        longitude: r.longitude,
        status: r.status,
        priority: r.priority,
        createdAt: r.createdAt,
        imageUrl: r.imageUrl,
        isSample: r.isSample,
      })),
    [filtered]
  );

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsMessage('Geolocation is not supported by your browser.');
      return;
    }
    setGpsMessage('Requesting current location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
        setGpsMessage(
          `Centered near your location (±${Math.round(pos.coords.accuracy)}m).`
        );
      },
      () => {
        setGpsMessage('Location permission denied. Showing Belagavi city overview.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectMarker = (id: string) => {
    const found = publicReports.find((r) => r.complaintId === id) || null;
    setSelected(found);
  };

  const content = (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-[#1E293B] mr-1">
            <Filter className="w-4 h-4 text-slate-400" />
            Filters
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:border-[#15803D]"
          >
            <option value="ALL">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:border-[#15803D]"
          >
            <option value="ALL">All Categories</option>
            {WASTE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by locality"
            value={localityFilter}
            onChange={(e) => setLocalityFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:border-[#15803D]"
          >
            <option value="ALL">All Localities</option>
            {BELAGAVI_LOCALITIES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filtered.length} report{filtered.length === 1 ? '' : 's'} shown
          </span>
          <button
            type="button"
            onClick={handleLocateMe}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-medium text-[#1E293B] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Navigation className="w-4 h-4 text-[#15803D]" />
            My Location
          </button>
        </div>
      </div>

      {gpsMessage && (
        <p className="text-xs text-slate-600 px-1">{gpsMessage}</p>
      )}

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 px-1">
        {COMPLAINT_STATUSES.map((status: ComplaintStatus) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: getStatusColorHex(status) }}
              aria-hidden="true"
            />
            {status}
          </span>
        ))}
        <span className="text-slate-400 ml-auto">
          {authMode === 'live'
            ? 'Public view · Citizen contact details hidden'
            : 'Sample Belagavi dataset · Citizen contact details hidden'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={selected ? 'lg:col-span-8' : 'lg:col-span-12'}>
          <LeafletMap
            markers={markers}
            heightClass="h-[520px]"
            pickedCoords={userCoords}
            onSelectMarker={handleSelectMarker}
          />
        </div>

        {selected && (
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="aspect-[16/10] w-full bg-slate-100">
              <ImageWithFallback
                src={selected.imageUrl}
                alt={selected.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-mono text-slate-500">
                  {selected.complaintId}
                  {selected.isSample ? ' · Sample' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-xs text-slate-500 hover:text-[#1E293B] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <h3 className="text-base font-bold text-[#1E293B] leading-snug">
                {selected.title}
              </h3>
              <div className="space-y-1.5 text-sm text-slate-600">
                <p>
                  <span className="text-slate-400">Category:</span> {selected.category}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    {selected.locality}
                    {selected.address ? ` · ${selected.address}` : ''}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">Status:</span>{' '}
                  <span className={`font-semibold ${getStatusTextClass(selected.status)}`}>
                    {selected.status}
                  </span>
                </p>
                <p className="tabular-nums">
                  <span className="text-slate-400">Reported:</span> {formatDate(selected.createdAt)}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <Link
                  to={
                    embeddedInCitizen
                      ? `/citizen/track/${selected.complaintId}`
                      : `/track?id=${selected.complaintId}`
                  }
                  className="flex-1 text-center px-4 py-2 rounded-lg bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors"
                >
                  Track Progress
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (embeddedInCitizen) {
    return (
      <DashboardLayout
        role="citizen"
        title="Nearby Garbage Reports"
        subtitle="Explore public sanitation reports across Belagavi localities."
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            Explore Garbage Reports Map
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Interactive OpenStreetMap view showing reported waste locations, status colors,
            and municipal cleanup progress.
          </p>
        </div>
        {content}
      </section>
    </PublicLayout>
  );
}
