import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, Download, RotateCcw } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useApp } from '../../contexts/AppContext';
import {
  calculateAvgResolutionHours,
  exportComplaintsToCsv,
  formatDate,
} from '../../lib/utils';

const PIE_COLORS = ['#15803D', '#EA580C', '#0891B2', '#D97706', '#2563EB', '#64748B'];

export function AdminAnalyticsPage() {
  const { complaints, workers, authMode } = useApp();

  const dailyData = useMemo(() => {
    const map = new Map<string, number>();
    complaints.forEach((c) => {
      const label = formatDate(c.createdAt);
      map.set(label, (map.get(label) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([date, count]) => ({ date, count }))
      .slice(-10);
  }, [complaints]);

  const statusSplit = useMemo(() => {
    const resolved = complaints.filter(
      (c) => c.status === 'Resolved' || c.status === 'Closed'
    ).length;
    const pending = complaints.length - resolved;
    return [
      { name: 'Resolved & Closed', value: resolved },
      { name: 'Open / Pending', value: pending },
    ];
  }, [complaints]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    complaints.forEach((c) => map.set(c.category, (map.get(c.category) || 0) + 1));
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [complaints]);

  const localityStats = useMemo(() => {
    const map = new Map<string, { locality: string; total: number; resolved: number; open: number }>();
    complaints.forEach((c) => {
      const entry = map.get(c.locality) || {
        locality: c.locality,
        total: 0,
        resolved: 0,
        open: 0,
      };
      entry.total += 1;
      if (c.status === 'Resolved' || c.status === 'Closed') entry.resolved += 1;
      else entry.open += 1;
      map.set(c.locality, entry);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [complaints]);

  const workerData = useMemo(
    () =>
      workers.map((w) => ({
        name: w.name.split(' ')[0],
        completed: w.completedTasks,
        active: w.activeTasks,
      })),
    [workers]
  );

  const avgHours = useMemo(() => calculateAvgResolutionHours(complaints), [complaints]);

  return (
    <DashboardLayout
      role="admin"
      title="Analytics & Reports"
      subtitle={`Operational sanitation trends · Avg resolution time: ${avgHours} hrs${
        authMode === 'demo' ? ' · Sample dataset' : ''
      }`}
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => exportComplaintsToCsv(complaints, 'cleancity-analytics-report.csv')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Full CSV Report
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Complaints over time */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#1E293B] mb-1">Complaints Received by Date</h2>
            <p className="text-xs text-slate-500 mb-4">Daily intake volume</p>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Reports"
                    stroke="#15803D"
                    fill="#10B981"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Resolved vs Pending */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#1E293B] mb-1">Resolved vs Pending</h2>
            <p className="text-xs text-slate-500 mb-4">Overall closure ratio</p>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusSplit}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {statusSplit.map((_, idx) => (
                      <Cell key={idx} fill={idx === 0 ? '#15803D' : '#EA580C'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Most frequent waste categories */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#1E293B] mb-1">Waste Categories</h2>
            <p className="text-xs text-slate-500 mb-4">Most frequently reported issues</p>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryData}
                  layout="vertical"
                  margin={{ left: 24, right: 12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={125}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <Tooltip />
                  <Bar dataKey="value" name="Complaints" radius={[0, 4, 4, 0]}>
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Worker completion stats */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#1E293B] mb-1">Worker Task Completion</h2>
            <p className="text-xs text-slate-500 mb-4">Completed vs active tasks per worker</p>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workerData} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="completed" name="Completed" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="active" name="Active" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 5. Locality Hotspot Ranking Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#1E293B]">Area-Wise Distribution &amp; Hotspot Ranking</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Locality</th>
                  <th className="px-6 py-3 text-right">Total Reports</th>
                  <th className="px-6 py-3 text-right">Open</th>
                  <th className="px-6 py-3 text-right">Resolved</th>
                  <th className="px-6 py-3 text-right">Resolution Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {localityStats.map((row) => {
                  const rate = row.total > 0 ? Math.round((row.resolved / row.total) * 100) : 0;
                  return (
                    <tr key={row.locality}>
                      <td className="px-6 py-3.5 font-medium text-[#1E293B]">{row.locality}</td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums">{row.total}</td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-orange-700">
                        {row.open}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#15803D]">
                        {row.resolved}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold">
                        {rate}%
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

export function AdminProfilePage() {
  const { profile, authMode, seedSampleDatasetToFirestore, resetDemoDataset } = useApp();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const handleSeed = async () => {
    setBusy(true);
    setMessage('');
    try {
      const count = await seedSampleDatasetToFirestore();
      setMessage(`Seeded ${count} clearly labeled sample Belagavi complaints and 5 workers into Firestore.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to seed sample data.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = () => {
    resetDemoDataset();
    setMessage('Demo Mode dataset reset to the original 15 Belagavi sample complaints and 5 workers.');
  };

  return (
    <DashboardLayout
      role="admin"
      title="Admin Profile & Setup"
      subtitle="Account details, database initialization, and demo dataset controls."
    >
      <div className="max-w-3xl space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2 text-sm">
          <h2 className="text-base font-bold text-[#1E293B]">Administrator Account</h2>
          <p className="text-slate-600">
            <span className="text-slate-400">Name:</span> {profile?.fullName}
          </p>
          <p className="text-slate-600">
            <span className="text-slate-400">Email:</span> {profile?.email}
          </p>
          <p className="text-slate-600">
            <span className="text-slate-400">Mode:</span>{' '}
            {authMode === 'live' ? 'Live Firebase Firestore' : 'Demo Mode (Browser Local Storage)'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1E293B]">Sample Dataset Controls</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Use these explicit actions to load demonstration records representing Belagavi,
            Karnataka. All sample complaints are flagged with{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">isSample: true</code>.
          </p>
          {message && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#15803D]">
              {message}
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            {authMode === 'live' ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleSeed}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-60"
              >
                <Database className="w-4 h-4" />
                {busy ? 'Seeding...' : 'Seed Sample Records to Firestore'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-[#1E293B] hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo Dataset
              </button>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
