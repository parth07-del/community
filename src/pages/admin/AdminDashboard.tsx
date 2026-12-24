import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useApp } from '../../contexts/AppContext';
import { calculateAvgResolutionHours, isSameCalendarDay } from '../../lib/utils';
import type { AIHotspotInsights } from '../../types';

export function AdminDashboard() {
  const { complaints, workers, authMode } = useApp();
  const [insights, setInsights] = useState<AIHotspotInsights | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [insightError, setInsightError] = useState('');

  const metrics = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === 'Submitted').length;
    const verified = complaints.filter((c) => c.status === 'Verified').length;
    const assigned = complaints.filter((c) => c.status === 'Assigned').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter(
      (c) => c.status === 'Resolved' || c.status === 'Closed'
    ).length;
    const today = complaints.filter((c) => isSameCalendarDay(c.createdAt)).length;
    const avgHours = calculateAvgResolutionHours(complaints);
    return { total, pending, verified, assigned, inProgress, resolved, today, avgHours };
  }, [complaints]);

  const localityChartData = useMemo(() => {
    const counts = new Map<string, { locality: string; open: number; resolved: number }>();
    complaints.forEach((c) => {
      const row = counts.get(c.locality) || { locality: c.locality, open: 0, resolved: 0 };
      if (c.status === 'Resolved' || c.status === 'Closed') {
        row.resolved += 1;
      } else {
        row.open += 1;
      }
      counts.set(c.locality, row);
    });
    return Array.from(counts.values()).sort((a, b) => b.open + b.resolved - (a.open + a.resolved));
  }, [complaints]);

  const categorySummary = useMemo(() => {
    const map = new Map<string, number>();
    complaints.forEach((c) => map.set(c.category, (map.get(c.category) || 0) + 1));
    return Array.from(map.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [complaints]);

  const hasSampleRecords = complaints.some((c) => c.isSample) || authMode === 'demo';

  const handleGenerateInsights = async () => {
    if (complaints.length === 0) {
      setInsightError('No complaint records available to analyze yet.');
      return;
    }
    setLoadingInsights(true);
    setInsightError('');
    try {
      const summary = {
        totalComplaints: metrics.total,
        openComplaints: metrics.total - metrics.resolved,
        resolvedComplaints: metrics.resolved,
        avgResolutionHours: metrics.avgHours,
        byLocality: localityChartData,
        byCategory: categorySummary,
        activeWorkers: workers.filter((w) => w.availability !== 'Off Duty').length,
      };
      const response = await fetch('/api/ai/hotspot-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary, isSampleData: hasSampleRecords }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not generate AI insights.');
      }
      setInsights(data as AIHotspotInsights);
    } catch (err) {
      setInsightError(
        err instanceof Error ? err.message : 'Unable to reach AI hotspot analysis service.'
      );
    } finally {
      setLoadingInsights(false);
    }
  };

  const kpiCards = [
    { label: 'Total Complaints', value: metrics.total, tone: 'text-[#1E293B]' },
    { label: 'Pending Review', value: metrics.pending, tone: 'text-orange-600' },
    { label: 'Verified', value: metrics.verified, tone: 'text-amber-600' },
    { label: 'Assigned', value: metrics.assigned, tone: 'text-blue-600' },
    { label: 'In Progress', value: metrics.inProgress, tone: 'text-cyan-700' },
    { label: 'Resolved & Closed', value: metrics.resolved, tone: 'text-[#15803D]' },
    { label: 'Avg Resolution Time', value: `${metrics.avgHours}h`, tone: 'text-[#1E293B]' },
    { label: 'Received Today', value: metrics.today, tone: 'text-[#15803D]' },
  ];

  return (
    <DashboardLayout
      role="admin"
      title="Municipal Overview"
      subtitle="City-wide sanitation monitoring, dispatch, and resolution performance."
    >
      <div className="space-y-6">
        {/* 8 KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {kpiCards.map((k) => (
            <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              <p className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums mt-2 ${k.tone}`}>
                {k.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Locality Chart */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">
                  Complaints by Locality
                </h2>
                <p className="text-xs text-slate-500">
                  Open vs resolved counts across reported wards
                </p>
              </div>
              <Link
                to="/admin/analytics"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
              >
                Full Analytics
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={localityChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="locality" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="open" name="Open" fill="#EA580C" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#15803D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Garbage Hotspot Insights */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">
                  AI Hotspot Insights
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Powered by Gemini analyzing current complaint records
                  {hasSampleRecords ? ' (includes sample data)' : ''}.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateInsights}
              disabled={loadingInsights}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60"
            >
              {loadingInsights ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {loadingInsights ? 'Analyzing Records...' : 'Generate Hotspot Insights'}
            </button>

            {insightError && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {insightError}
              </div>
            )}

            {insights ? (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                {insights.basedOnSampleData && (
                  <p className="text-[11px] font-medium text-amber-800">
                    Derived from sample Belagavi demonstration data
                  </p>
                )}
                <p className="text-sm font-bold text-[#1E293B]">{insights.headline}</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {insights.hotspotSummary}
                </p>
                <ul className="space-y-2">
                  {insights.recommendations.map((rec, i) => (
                    <li key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-xs font-semibold text-[#1E293B]">
                        {rec.title} · <span className="text-[#15803D]">{rec.locality}</span>
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{rec.detail}</p>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-500">{insights.resolutionNote}</p>
              </div>
            ) : (
              <div className="pt-2 space-y-2 text-xs text-slate-600">
                <p className="font-medium text-[#1E293B]">Top reported categories right now:</p>
                {categorySummary.slice(0, 4).map((item) => (
                  <div key={item.category} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-b-0">
                    <span>{item.category}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#1E293B]">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
