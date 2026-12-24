import React, { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LeafletMap } from '../../components/LeafletMap';
import { StatusTimeline } from '../../components/StatusTimeline';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { useApp } from '../../contexts/AppContext';
import {
  BELAGAVI_LOCALITIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  WASTE_CATEGORIES,
  type Complaint,
  type ComplaintPriority,
  type ComplaintStatus,
} from '../../types';
import {
  exportComplaintsToCsv,
  formatDate,
  getPriorityTextClass,
  getStatusTextClass,
} from '../../lib/utils';

export function AdminComplaintsPage() {
  const {
    complaints,
    workers,
    updateComplaintStatus,
    assignWorkerToComplaint,
    getHistoryForComplaint,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [localityFilter, setLocalityFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('Verified');
  const [nextPriority, setNextPriority] = useState<ComplaintPriority>('Medium');
  const [remarks, setRemarks] = useState('');
  const [workerPickId, setWorkerPickId] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const selected: Complaint | null = useMemo(
    () => complaints.find((c) => c.complaintId === selectedId) || null,
    [complaints, selectedId]
  );

  const openManage = (c: Complaint) => {
    setSelectedId(c.complaintId);
    setNextStatus(c.status);
    setNextPriority(c.priority);
    setWorkerPickId(c.assignedWorkerId || '');
    setRemarks('');
    setActionMsg('');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priorityRank: Record<string, number> = {
      Critical: 4,
      High: 3,
      Medium: 2,
      Low: 1,
    };

    return complaints
      .filter((c) => {
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
        if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
        if (localityFilter !== 'ALL' && c.locality !== localityFilter) return false;
        if (dateFilter && !c.createdAt.startsWith(dateFilter)) return false;
        if (
          q &&
          !c.complaintId.toLowerCase().includes(q) &&
          !c.citizenName.toLowerCase().includes(q) &&
          !c.title.toLowerCase().includes(q) &&
          !c.locality.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === 'priority') {
          return (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [complaints, search, statusFilter, categoryFilter, localityFilter, dateFilter, sortBy]);

  const handleStatusSave = async () => {
    if (!selected) return;
    setActionBusy(true);
    setActionMsg('');
    try {
      await updateComplaintStatus(selected.complaintId, nextStatus, remarks, {
        priority: nextPriority,
      });
      setRemarks('');
      setActionMsg(`Status updated to ${nextStatus} and citizen notified.`);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAssignWorker = async () => {
    if (!selected || !workerPickId) return;
    const worker = workers.find((w) => w.workerId === workerPickId);
    if (!worker) return;
    setActionBusy(true);
    setActionMsg('');
    try {
      await assignWorkerToComplaint(selected.complaintId, worker, remarks);
      setNextStatus('Assigned');
      setRemarks('');
      setActionMsg(`Assigned to ${worker.name} (${worker.workerId}).`);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Assignment failed.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Complaint Management"
      subtitle="Verify reports, assign sanitation workers, update statuses, and audit history."
    >
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, citizen, title, or locality..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <button
              type="button"
              onClick={() => exportComplaintsToCsv(filtered)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-[#1E293B] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export CSV ({filtered.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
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
              aria-label="Filter by locality"
              value={localityFilter}
              onChange={(e) => setLocalityFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Localities</option>
              {BELAGAVI_LOCALITIES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            />

            <select
              aria-label="Sort complaints"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white ml-auto"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Highest Priority</option>
            </select>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Complaint ID</th>
                  <th className="px-4 py-3">Citizen</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assigned Worker</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                      No complaints match your search and filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.complaintId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {c.complaintId}
                      </td>
                      <td className="px-4 py-3 text-[#1E293B] whitespace-nowrap">
                        {c.citizenName}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{c.category}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{c.locality}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className={`px-4 py-3 whitespace-nowrap ${getPriorityTextClass(c.priority)}`}>
                        {c.priority}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {c.assignedWorkerName || 'Unassigned'}
                      </td>
                      <td className={`px-4 py-3 font-semibold whitespace-nowrap ${getStatusTextClass(c.status)}`}>
                        {c.status}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openManage(c)}
                          className="px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Manage Complaint Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  {selected.complaintId} · Reported by {selected.citizenName}
                  {selected.isSample ? ' · Sample' : ''}
                </p>
                <h2 className="text-xl font-bold text-[#1E293B] mt-1">{selected.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-[#15803D]">
                {actionMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500">Reported Photo</p>
                <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
                  <ImageWithFallback
                    src={selected.imageUrl}
                    alt={selected.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {selected.afterCleaningImageUrl && (
                  <div className="pt-2">
                    <p className="text-xs font-semibold text-[#15803D] mb-1">After-Cleaning Proof</p>
                    <div className="rounded-xl overflow-hidden border border-emerald-200 aspect-[4/3]">
                      <ImageWithFallback
                        src={selected.afterCleaningImageUrl}
                        alt="After cleaning proof"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-500">Location Map</p>
                <LeafletMap
                  center={[selected.latitude, selected.longitude]}
                  zoom={15}
                  heightClass="h-[240px]"
                  markers={[
                    {
                      id: selected.complaintId,
                      title: selected.title,
                      category: selected.category,
                      locality: selected.locality,
                      latitude: selected.latitude,
                      longitude: selected.longitude,
                      status: selected.status,
                      createdAt: selected.createdAt,
                    },
                  ]}
                />
                <p className="text-xs text-slate-600">
                  {selected.address}, {selected.locality} ·{' '}
                  <span className="font-mono tabular-nums">
                    {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                  </span>
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{selected.description}</p>
              </div>
            </div>

            {/* Assign Worker & Update Status Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-200 pt-5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#1E293B]">Assign Sanitation Worker</h3>
                <select
                  value={workerPickId}
                  onChange={(e) => setWorkerPickId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  <option value="">Select worker...</option>
                  {workers.map((w) => (
                    <option key={w.workerId} value={w.workerId}>
                      {w.name} ({w.workerId}) · {w.locality} · {w.availability} · {w.activeTasks} active
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={actionBusy || !workerPickId}
                  onClick={handleAssignWorker}
                  className="w-full py-2 rounded-lg bg-[#1E293B] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                >
                  Assign / Reassign Worker
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#1E293B]">Update Status &amp; Priority</h3>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={nextPriority}
                    onChange={(e) => setNextPriority(e.target.value as ComplaintPriority)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {COMPLAINT_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional remarks for audit log & citizen notification..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleStatusSave}
                  className="w-full py-2 rounded-lg bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-50"
                >
                  Save Status Update
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <StatusTimeline
                currentStatus={selected.status}
                history={getHistoryForComplaint(selected.complaintId)}
              />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
