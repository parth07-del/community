import type { Complaint, ComplaintPriority, ComplaintStatus } from '../types';

export function generateComplaintId(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `CC-BLG-${year}-${rand}${suffix}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStatusColorHex(status: ComplaintStatus): string {
  switch (status) {
    case 'Submitted':
      return '#EA580C'; // orange-600
    case 'Verified':
      return '#D97706'; // amber-600
    case 'Assigned':
      return '#2563EB'; // blue-600
    case 'In Progress':
      return '#0891B2'; // cyan-600
    case 'Resolved':
      return '#15803D'; // civic green
    case 'Closed':
      return '#475569'; // slate-600
    default:
      return '#64748B';
  }
}

export function getStatusTextClass(status: ComplaintStatus): string {
  switch (status) {
    case 'Submitted':
      return 'text-orange-700';
    case 'Verified':
      return 'text-amber-700';
    case 'Assigned':
      return 'text-blue-700';
    case 'In Progress':
      return 'text-cyan-700';
    case 'Resolved':
      return 'text-[#15803D]';
    case 'Closed':
      return 'text-slate-600';
    default:
      return 'text-slate-600';
  }
}

export function getPriorityTextClass(priority: ComplaintPriority): string {
  switch (priority) {
    case 'Critical':
      return 'text-red-700 font-semibold';
    case 'High':
      return 'text-orange-700 font-medium';
    case 'Medium':
      return 'text-amber-700';
    case 'Low':
      return 'text-slate-600';
    default:
      return 'text-slate-600';
  }
}

export function calculateAvgResolutionHours(complaints: Complaint[]): number {
  const resolved = complaints.filter((c) => c.resolvedAt);
  if (resolved.length === 0) return 0;
  const totalMs = resolved.reduce((acc, c) => {
    const start = new Date(c.createdAt).getTime();
    const end = new Date(c.resolvedAt as string).getTime();
    return acc + Math.max(0, end - start);
  }, 0);
  return Math.round((totalMs / resolved.length / (1000 * 60 * 60)) * 10) / 10;
}

export function exportComplaintsToCsv(complaints: Complaint[], filename = 'cleancity-complaints.csv') {
  const headers = [
    'Complaint ID',
    'Title',
    'Citizen Name',
    'Category',
    'Locality',
    'Address',
    'Latitude',
    'Longitude',
    'Priority',
    'Status',
    'Assigned Worker',
    'Department',
    'Reported At',
    'Resolved At',
    'Dataset Type',
  ];

  const escape = (val: string | number | boolean | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = complaints.map((c) =>
    [
      c.complaintId,
      c.title,
      c.citizenName,
      c.category,
      c.locality,
      c.address,
      c.latitude,
      c.longitude,
      c.priority,
      c.status,
      c.assignedWorkerName || 'Unassigned',
      c.department || '',
      c.createdAt,
      c.resolvedAt || '',
      c.isSample ? 'Sample' : 'Live',
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.map(escape).join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function isSameCalendarDay(iso: string, ref = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}
