import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FilePlus2, Map, SearchCheck } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useApp } from '../../contexts/AppContext';
import { formatDate, getStatusTextClass } from '../../lib/utils';

export function CitizenDashboard() {
  const { profile, complaints, unreadCount } = useApp();

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter(
      (c) => c.status === 'Submitted' || c.status === 'Verified'
    ).length;
    const inProgress = complaints.filter(
      (c) => c.status === 'Assigned' || c.status === 'In Progress'
    ).length;
    const resolved = complaints.filter(
      (c) => c.status === 'Resolved' || c.status === 'Closed'
    ).length;
    return { total, pending, inProgress, resolved };
  }, [complaints]);

  const recent = complaints.slice(0, 5);

  return (
    <DashboardLayout
      role="citizen"
      title={`Welcome, ${profile?.fullName?.split(' ')[0] || 'Citizen'}`}
      subtitle={`Locality: ${profile?.area || 'Belagavi'} · ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
    >
      <div className="space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Submitted</p>
            <p className="text-3xl font-bold text-[#1E293B] font-mono tabular-nums mt-2">
              {stats.total}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">Pending Review</p>
            <p className="text-3xl font-bold text-orange-600 font-mono tabular-nums mt-2">
              {stats.pending}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">In Progress</p>
            <p className="text-3xl font-bold text-cyan-700 font-mono tabular-nums mt-2">
              {stats.inProgress}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">Resolved</p>
            <p className="text-3xl font-bold text-[#15803D] font-mono tabular-nums mt-2">
              {stats.resolved}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/citizen/report"
            className="bg-[#15803D] text-white rounded-2xl p-6 hover:bg-[#166534] transition-colors flex flex-col justify-between"
          >
            <FilePlus2 className="w-6 h-6 mb-4" />
            <div>
              <h2 className="text-lg font-bold">Quick Report Garbage</h2>
              <p className="text-xs text-emerald-100 mt-1">
                Upload a photo, auto-capture GPS, and run AI waste detection.
              </p>
            </div>
          </Link>

          <Link
            to="/citizen/track"
            className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-[#15803D] transition-colors flex flex-col justify-between"
          >
            <SearchCheck className="w-6 h-6 text-[#15803D] mb-4" />
            <div>
              <h2 className="text-base font-bold text-[#1E293B]">Track Complaint ID</h2>
              <p className="text-xs text-slate-600 mt-1">
                Check timeline updates and confirm resolved issues.
              </p>
            </div>
          </Link>

          <Link
            to="/citizen/map"
            className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-[#15803D] transition-colors flex flex-col justify-between"
          >
            <Map className="w-6 h-6 text-[#15803D] mb-4" />
            <div>
              <h2 className="text-base font-bold text-[#1E293B]">Nearby Reports Map</h2>
              <p className="text-xs text-slate-600 mt-1">
                Inspect reported waste spots across Belagavi localities.
              </p>
            </div>
          </Link>
        </div>

        {/* Recent Activity Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E293B]">Recent Complaints</h2>
            <Link
              to="/citizen/complaints"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-slate-600 mb-4">
                You have not submitted any complaints yet.
              </p>
              <Link
                to="/citizen/report"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534]"
              >
                <FilePlus2 className="w-4 h-4" />
                Submit First Complaint
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Complaint ID</th>
                    <th className="px-6 py-3">Issue</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((c) => (
                    <tr key={c.complaintId} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {c.complaintId}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-[#1E293B] max-w-[260px] truncate">
                        {c.title}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 whitespace-nowrap">
                        {c.category}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className={`px-6 py-3.5 font-semibold whitespace-nowrap ${getStatusTextClass(c.status)}`}>
                        {c.status}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <Link
                          to={`/citizen/track/${c.complaintId}`}
                          className="text-xs font-semibold text-[#15803D] hover:underline"
                        >
                          Track
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
