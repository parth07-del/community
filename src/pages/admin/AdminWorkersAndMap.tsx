import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LeafletMap } from '../../components/LeafletMap';
import { useApp } from '../../contexts/AppContext';
import {
  BELAGAVI_LOCALITIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  WASTE_CATEGORIES,
  type WorkerProfile,
} from '../../types';
import { getStatusColorHex } from '../../lib/utils';

export function AdminWorkersPage() {
  const { workers, complaints, createWorker, updateWorker } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [locality, setLocality] = useState<string>(BELAGAVI_LOCALITIES[0]);
  const [availability, setAvailability] = useState<WorkerProfile['availability']>('Available');
  const [userId, setUserId] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSaving(true);
    setMsg('');
    try {
      const created = await createWorker({
        name,
        phone,
        locality,
        availability,
        userId: userId || undefined,
      });
      setName('');
      setPhone('');
      setUserId('');
      setMsg(`Created worker profile ${created.name} (${created.workerId}).`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to create worker.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Sanitation Workers"
      subtitle="Create worker profiles, monitor active workloads, and manage shift availability."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1E293B]">Add Sanitation Worker</h2>
          {msg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#15803D]">
              {msg}
            </div>
          )}
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Worker Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Locality</label>
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {BELAGAVI_LOCALITIES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Availability</label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as WorkerProfile['availability'])}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="Available">Available</option>
                  <option value="On Duty">On Duty</option>
                  <option value="Off Duty">Off Duty</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Linked Auth UID (Optional)
              </label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Firebase Auth UID for worker login"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Adding...' : 'Create Worker Profile'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Worker ID</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Locality</th>
                  <th className="px-5 py-3 text-right">Active</th>
                  <th className="px-5 py-3 text-right">Completed</th>
                  <th className="px-5 py-3">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workers.map((w) => {
                  const liveAssigned = complaints.filter(
                    (c) =>
                      c.assignedWorkerId === w.workerId &&
                      c.status !== 'Resolved' &&
                      c.status !== 'Closed'
                  ).length;
                  return (
                    <tr key={w.workerId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {w.workerId}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#1E293B] whitespace-nowrap">
                        {w.name}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {w.phone}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{w.locality}</td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-orange-700">
                        {Math.max(w.activeTasks, liveAssigned)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#15803D]">
                        {w.completedTasks}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`Availability for ${w.name}`}
                          value={w.availability}
                          onChange={(e) =>
                            void updateWorker(w.workerId, {
                              availability: e.target.value as WorkerProfile['availability'],
                            })
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs"
                        >
                          <option value="Available">Available</option>
                          <option value="On Duty">On Duty</option>
                          <option value="Off Duty">Off Duty</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminMapPage() {
  const { complaints } = useApp();
  const [locality, setLocality] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [showHotspots, setShowHotspots] = useState(true);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (locality !== 'ALL' && c.locality !== locality) return false;
      if (status !== 'ALL' && c.status !== status) return false;
      if (category !== 'ALL' && c.category !== category) return false;
      if (priority !== 'ALL' && c.priority !== priority) return false;
      return true;
    });
  }, [complaints, locality, status, category, priority]);

  return (
    <DashboardLayout
      role="admin"
      title="Waste Management Map"
      subtitle="Monitor city-wide complaints, active operations, and high-frequency garbage hotspots."
    >
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Localities</option>
              {BELAGAVI_LOCALITIES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Categories</option>
              {WASTE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Priorities</option>
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={showHotspots}
              onChange={(e) => setShowHotspots(e.target.checked)}
              className="accent-[#15803D]"
            />
            Show Hotspot Zones
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 px-1">
          {COMPLAINT_STATUSES.map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: getStatusColorHex(s) }}
                aria-hidden="true"
              />
              {s}
            </span>
          ))}
        </div>

        <LeafletMap
          showHotspots={showHotspots}
          heightClass="h-[560px]"
          markers={filtered.map((c) => ({
            id: c.complaintId,
            title: c.title,
            category: c.category,
            locality: c.locality,
            address: c.address,
            latitude: c.latitude,
            longitude: c.longitude,
            status: c.status,
            priority: c.priority,
            createdAt: c.createdAt,
            imageUrl: c.imageUrl,
            isSample: c.isSample,
          }))}
        />
      </div>
    </DashboardLayout>
  );
}
