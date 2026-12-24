import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Search, Star } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { DashboardLayout } from '../components/DashboardLayout';
import { StatusTimeline } from '../components/StatusTimeline';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useApp } from '../contexts/AppContext';
import type { Complaint, PublicReport } from '../types';
import { formatDateTime, getPriorityTextClass, getStatusTextClass } from '../lib/utils';

export function TrackComplaintPage({ embeddedInCitizen = false }: { embeddedInCitizen?: boolean }) {
  const params = useParams<{ complaintId?: string }>();
  const [searchParams] = useSearchParams();
  const {
    profile,
    complaints,
    findPublicReportById,
    getHistoryForComplaint,
    submitCitizenFeedback,
  } = useApp();

  const initialId = params.complaintId || searchParams.get('id') || '';
  const [queryId, setQueryId] = useState(initialId);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PublicReport | null>(null);
  const [ownedComplaint, setOwnedComplaint] = useState<Complaint | null>(null);

  // Feedback form
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  const performLookup = async (idToFind: string) => {
    const cleaned = idToFind.trim().toUpperCase();
    if (!cleaned) {
      setError('Enter a complaint ID (for example, CC-BLG-2026-1001).');
      return;
    }
    setError('');
    setSearching(true);
    setFeedbackSaved(false);
    try {
      const own =
        complaints.find((c) => c.complaintId.toUpperCase() === cleaned) || null;
      setOwnedComplaint(own);
      if (own) {
        setFeedback(own.citizenFeedback || '');
        setRating(own.citizenRating || 5);
        setResult({
          complaintId: own.complaintId,
          title: own.title,
          category: own.category,
          locality: own.locality,
          address: own.address,
          latitude: own.latitude,
          longitude: own.longitude,
          priority: own.priority,
          status: own.status,
          department: own.department,
          imageUrl: own.imageUrl,
          afterCleaningImageUrl: own.afterCleaningImageUrl,
          isSample: own.isSample,
          createdAt: own.createdAt,
          updatedAt: own.updatedAt,
        });
      } else {
        const pub = await findPublicReportById(cleaned);
        setResult(pub);
        if (!pub) {
          setError(`No complaint found with ID "${cleaned}". Check the ID and try again.`);
        }
      }
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      setQueryId(initialId);
      void performLookup(initialId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(queryId);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownedComplaint) return;
    setFeedbackSaving(true);
    try {
      await submitCitizenFeedback(ownedComplaint.complaintId, rating, feedback);
      setFeedbackSaved(true);
      setOwnedComplaint({
        ...ownedComplaint,
        citizenRating: rating,
        citizenFeedback: feedback.trim(),
      });
    } finally {
      setFeedbackSaving(false);
    }
  };

  const history = result ? getHistoryForComplaint(result.complaintId) : [];

  const body = (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter Complaint ID (e.g. CC-BLG-2026-1001)"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-6 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {searching ? 'Searching...' : 'Track Status'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Quick sample IDs:</span>
          {['CC-BLG-2026-1001', 'CC-BLG-2026-1004', 'CC-BLG-2026-1007'].map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setQueryId(id);
                void performLookup(id);
              }}
              className="font-mono text-[#15803D] hover:underline cursor-pointer"
            >
              {id}
            </button>
          ))}
        </div>

        {embeddedInCitizen && complaints.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">Your Complaints:</p>
            <div className="flex flex-wrap gap-2">
              {complaints.slice(0, 6).map((c) => (
                <button
                  key={c.complaintId}
                  type="button"
                  onClick={() => {
                    setQueryId(c.complaintId);
                    void performLookup(c.complaintId);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-[#1E293B] hover:border-[#15803D] hover:bg-emerald-50/40 cursor-pointer"
                >
                  {c.complaintId}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-mono text-slate-500">
                {result.complaintId}
                {result.isSample ? ' · Sample record' : ''}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1E293B] mt-1">
                {result.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600 mt-2">
                <span>{result.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {result.locality}
                </span>
                <span aria-hidden="true">·</span>
                <span className={getPriorityTextClass(result.priority)}>
                  {result.priority} Priority
                </span>
                {result.department && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{result.department}</span>
                  </>
                )}
              </div>
            </div>

            <div className="shrink-0 text-left lg:text-right">
              <p className="text-xs text-slate-500">Current Status</p>
              <p className={`text-lg font-bold ${getStatusTextClass(result.status)}`}>
                {result.status}
              </p>
              <p className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                Submitted {formatDateTime(result.createdAt)}
              </p>
            </div>
          </div>

          {/* 6-step visual progression timeline */}
          <StatusTimeline currentStatus={result.status} history={history} />

          {/* Photos & Assignment details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">Reported Photograph</p>
              <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
                <ImageWithFallback
                  src={result.imageUrl}
                  alt={`Reported garbage at ${result.locality}`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">After-Cleaning Proof</p>
              {result.afterCleaningImageUrl ? (
                <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
                  <ImageWithFallback
                    src={result.afterCleaningImageUrl}
                    alt={`After cleaning photo at ${result.locality}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 aspect-[4/3] flex items-center justify-center p-6 text-center bg-slate-50">
                  <p className="text-sm text-slate-500">
                    {result.status === 'Resolved' || result.status === 'Closed'
                      ? 'No after-cleaning photo attached for this record.'
                      : 'After-cleaning verification photo will appear here once the sanitation team completes the task.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Citizen owner extra details & feedback */}
          {ownedComplaint && (
            <div className="border-t border-slate-200 pt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Assigned Worker / Unit</p>
                  <p className="font-medium text-[#1E293B] mt-0.5">
                    {ownedComplaint.assignedWorkerName || 'Pending assignment'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Completion Remarks</p>
                  <p className="font-medium text-[#1E293B] mt-0.5">
                    {ownedComplaint.completionRemarks || 'No completion remarks yet.'}
                  </p>
                </div>
              </div>

              {(ownedComplaint.status === 'Resolved' || ownedComplaint.status === 'Closed') &&
                profile?.uid === ownedComplaint.userId && (
                  <form
                    onSubmit={handleFeedbackSubmit}
                    className="mt-4 bg-emerald-50/60 border border-emerald-200 rounded-xl p-5 space-y-4"
                  >
                    <div>
                      <h3 className="text-sm font-bold text-[#1E293B]">
                        Confirm Resolution &amp; Share Feedback
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Let the municipality know whether this issue was properly resolved.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setRating(num)}
                          aria-label={`Rate ${num} out of 5`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              num <= rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-mono text-slate-600 ml-2 tabular-nums">
                        {rating}/5
                      </span>
                    </div>

                    <textarea
                      rows={3}
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Confirm the cleanup quality or leave additional notes..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-emerald-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
                    />

                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        disabled={feedbackSaving}
                        className="px-5 py-2 rounded-lg bg-[#15803D] text-white text-xs sm:text-sm font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-60"
                      >
                        {feedbackSaving ? 'Saving...' : 'Submit Feedback'}
                      </button>
                      {feedbackSaved && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                          <CheckCircle2 className="w-4 h-4" />
                          Feedback saved
                        </span>
                      )}
                    </div>
                  </form>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (embeddedInCitizen) {
    return (
      <DashboardLayout
        role="citizen"
        title="Track Complaint"
        subtitle="Check live progress and confirm resolution."
      >
        {body}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            Track Sanitation Complaint
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Look up any complaint by its unique tracking ID to inspect progress and photos.
          </p>
        </div>
        {body}
      </section>
    </PublicLayout>
  );
}
