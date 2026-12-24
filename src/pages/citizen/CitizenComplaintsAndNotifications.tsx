import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Search } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useApp } from '../../contexts/AppContext';
import {
  BELAGAVI_LOCALITIES,
  COMPLAINT_STATUSES,
} from '../../types';
import { formatDate, formatDateTime, getPriorityTextClass, getStatusTextClass } from '../../lib/utils';

export function CitizenComplaintsPage() {
  const { complaints } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.complaintId.toLowerCase().includes(q) &&
        !c.title.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter]);

  return (
    <DashboardLayout
      role="citizen"
      title="My Complaints"
      subtitle="Full history of sanitation reports submitted from your account."
    >
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, title, or category..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>
          <select
            aria-label="Filter complaints by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#15803D]"
          >
            <option value="ALL">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No complaints match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Locality</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.complaintId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#1E293B] max-w-[260px] truncate">
                      {c.title}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{c.category}</td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{c.locality}</td>
                    <td className={`px-5 py-3.5 whitespace-nowrap ${getPriorityTextClass(c.priority)}`}>
                      {c.priority}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className={`px-5 py-3.5 font-semibold whitespace-nowrap ${getStatusTextClass(c.status)}`}>
                      {c.status}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Link
                        to={`/citizen/track/${c.complaintId}`}
                        className="text-xs font-semibold text-[#15803D] hover:underline"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function CitizenNotificationsPage() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useApp();

  return (
    <DashboardLayout
      role="citizen"
      title="Notifications"
      subtitle={`${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`}
    >
      <div className="max-w-3xl bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1E293B]">Status Updates</h2>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
            >
              Mark all as read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No notifications yet. Updates appear when your complaint is verified, assigned, or resolved.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <li
                key={n.notificationId}
                className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  n.isRead ? 'bg-white' : 'bg-emerald-50/40'
                }`}
              >
                <div className="space-y-1">
                  <p className={`text-sm ${n.isRead ? 'text-slate-700' : 'font-semibold text-[#1E293B]'}`}>
                    {n.message}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {n.complaintId} · {formatDateTime(n.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Link
                    to={`/citizen/track/${n.complaintId}`}
                    className="text-xs font-semibold text-[#15803D] hover:underline"
                  >
                    View
                  </Link>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.notificationId)}
                      className="text-xs font-medium text-slate-600 hover:text-[#1E293B] cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
}

export function CitizenProfilePage() {
  const { profile, updateOwnProfile, authMode } = useApp();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [area, setArea] = useState(profile?.area || 'Tilakwadi');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateOwnProfile({ fullName, phone, area });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      role="citizen"
      title="My Profile"
      subtitle="Manage your personal contact information and preferred locality."
    >
      <div className="max-w-xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Email Address</label>
            <input
              type="email"
              readOnly
              value={profile?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Area / Locality</label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#15803D]"
              >
                {BELAGAVI_LOCALITIES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 text-xs text-slate-500">
            Account role: <strong className="text-[#1E293B] capitalize">{profile?.role}</strong> · Mode:{' '}
            <strong className="text-[#1E293B]">{authMode === 'live' ? 'Live Firebase' : 'Demo Mode'}</strong>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                <CheckCircle2 className="w-4 h-4" />
                Profile updated
              </span>
            )}
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
