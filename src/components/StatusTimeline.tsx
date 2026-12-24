import React from 'react';
import { Check, Circle } from 'lucide-react';
import { COMPLAINT_STATUSES, type ComplaintHistoryEntry, type ComplaintStatus } from '../types';
import { formatDateTime } from '../lib/utils';

interface StatusTimelineProps {
  currentStatus: ComplaintStatus;
  history: ComplaintHistoryEntry[];
}

export function StatusTimeline({ currentStatus, history }: StatusTimelineProps) {
  const currentIdx = COMPLAINT_STATUSES.indexOf(currentStatus);

  return (
    <div className="space-y-6">
      {/* Horizontal step indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {COMPLAINT_STATUSES.map((step, idx) => {
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const isReached = idx <= currentIdx;
          const entry = [...history].reverse().find((h) => h.newStatus === step);

          return (
            <div
              key={step}
              className={`rounded-xl border p-3 transition-colors ${
                isCurrent
                  ? 'border-[#15803D] bg-emerald-50/60'
                  : isCompleted
                    ? 'border-emerald-200 bg-white'
                    : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    isCompleted
                      ? 'bg-[#15803D] text-white'
                      : isCurrent
                        ? 'bg-[#10B981] text-white'
                        : 'bg-slate-200 text-slate-400'
                  }`}
                >
                  {isReached ? <Check className="w-3 h-3" strokeWidth={3} /> : <Circle className="w-2.5 h-2.5" />}
                </span>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  0{idx + 1}
                </span>
              </div>
              <p
                className={`text-xs font-semibold ${
                  isReached ? 'text-[#1E293B]' : 'text-slate-400'
                }`}
              >
                {step}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
                {entry ? formatDateTime(entry.timestamp) : isReached ? 'Recorded' : 'Pending'}
              </p>
            </div>
          );
        })}
      </div>

      {/* Audit history feed */}
      {history.length > 0 && (
        <div className="border-t border-slate-200 pt-5">
          <h4 className="text-sm font-semibold text-[#1E293B] mb-3">Status Update History</h4>
          <ol className="space-y-3">
            {[...history]
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
              .map((entry) => (
                <li
                  key={entry.historyId}
                  className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1E293B]">
                      {entry.previousStatus} to {entry.newStatus}
                      <span className="text-xs font-normal text-slate-500 ml-2">
                        · {entry.updatedBy} ({entry.updatedByRole})
                      </span>
                    </p>
                    {entry.remarks && (
                      <p className="text-xs text-slate-600 mt-0.5">{entry.remarks}</p>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                    {formatDateTime(entry.timestamp)}
                  </span>
                </li>
              ))}
          </ol>
        </div>
      )}
    </div>
  );
}
