import React, { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Camera, CheckCircle2, Loader2, MapPin } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LeafletMap } from '../../components/LeafletMap';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { useApp } from '../../contexts/AppContext';
import { compressImage, validateImageFile } from '../../lib/media';
import { formatDate, getPriorityTextClass, getStatusTextClass } from '../../lib/utils';

export function WorkerDashboard() {
  const { profile, complaints } = useApp();

  const stats = useMemo(() => {
    const total = complaints.length;
    const assigned = complaints.filter((c) => c.status === 'Assigned').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const completed = complaints.filter(
      (c) => c.status === 'Resolved' || c.status === 'Closed'
    ).length;
    return { total, assigned, inProgress, completed };
  }, [complaints]);

  return (
    <DashboardLayout
      role="worker"
      title={`Hello, ${profile?.fullName?.split(' ')[0] || 'Worker'}`}
      subtitle="Field sanitation assignments scoped exclusively to your account."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Assigned</p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-2 text-[#1E293B]">
              {stats.total}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">Awaiting Start</p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-2 text-blue-600">
              {stats.assigned}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">In Progress</p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-2 text-cyan-700">
              {stats.inProgress}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-500">Completed</p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-2 text-[#15803D]">
              {stats.completed}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E293B]">Your Assigned Tasks</h2>
            <Link to="/worker/tasks" className="text-xs font-semibold text-[#15803D] hover:underline">
              View All
            </Link>
          </div>
          <WorkerTaskListTable />
        </div>
      </div>
    </DashboardLayout>
  );
}

function WorkerTaskListTable() {
  const { complaints } = useApp();

  if (complaints.length === 0) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        No tasks are currently assigned to you.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
          <tr>
            <th className="px-5 py-3">Task ID</th>
            <th className="px-5 py-3">Issue</th>
            <th className="px-5 py-3">Locality</th>
            <th className="px-5 py-3">Priority</th>
            <th className="px-5 py-3">Reported</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {complaints.map((c) => (
            <tr key={c.complaintId} className="hover:bg-slate-50/70">
              <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                {c.complaintId}
              </td>
              <td className="px-5 py-3.5 font-medium text-[#1E293B] max-w-[260px] truncate">
                {c.title}
              </td>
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
                  to={`/worker/tasks/${c.complaintId}`}
                  className="px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534]"
                >
                  Open Task
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WorkerTasksPage() {
  return (
    <DashboardLayout
      role="worker"
      title="Assigned Tasks"
      subtitle="Review locations, start cleanups, and submit completion proof."
    >
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <WorkerTaskListTable />
      </div>
    </DashboardLayout>
  );
}

export function WorkerTaskDetailPage() {
  const { complaintId } = useParams<{ complaintId: string }>();
  const { complaints, updateComplaintStatus } = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const task = complaints.find((c) => c.complaintId === complaintId);

  const [afterPhoto, setAfterPhoto] = useState('');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!task) {
    return (
      <DashboardLayout role="worker" title="Task Not Found">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-600 mb-4">
            This task does not exist or is not assigned to your account.
          </p>
          <Link
            to="/worker/tasks"
            className="inline-block px-4 py-2 rounded-lg bg-[#15803D] text-white text-sm font-medium"
          >
            Back to Assigned Tasks
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const err = validateImageFile(file);
    if (err) {
      setError(err);
      return;
    }
    try {
      const processed = await compressImage(file);
      setAfterPhoto(processed.dataUrl);
    } catch {
      setError('Failed to process after-cleaning photograph.');
    }
  };

  const handleMarkInProgress = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateComplaintStatus(
        task.complaintId,
        'In Progress',
        remarks || 'Field sanitation team started cleaning work.'
      );
      setMessage('Task marked as In Progress.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkCompleted = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateComplaintStatus(
        task.complaintId,
        'Resolved',
        remarks || 'Site cleaned and waste transported to transfer station.',
        { afterCleaningImageDataUrl: afterPhoto || undefined }
      );
      setMessage(
        'Work submitted as Resolved. Municipal admin will verify before final closure.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const isClosedOrResolved = task.status === 'Resolved' || task.status === 'Closed';

  return (
    <DashboardLayout
      role="worker"
      title={task.complaintId}
      subtitle={`${task.category} · ${task.locality}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-bold text-[#1E293B]">{task.title}</h2>
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#15803D]" />
                {task.address}, {task.locality}
              </p>
            </div>
            <span className={`text-sm font-bold shrink-0 ${getStatusTextClass(task.status)}`}>
              {task.status}
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{task.description}</p>

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2">Reported Site Photograph</p>
            <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[16/10]">
              <ImageWithFallback
                src={task.imageUrl}
                alt={task.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <LeafletMap
            center={[task.latitude, task.longitude]}
            zoom={15}
            heightClass="h-[260px]"
            markers={[
              {
                id: task.complaintId,
                title: task.title,
                category: task.category,
                locality: task.locality,
                latitude: task.latitude,
                longitude: task.longitude,
                status: task.status,
                createdAt: task.createdAt,
              },
            ]}
          />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h3 className="text-base font-bold text-[#1E293B]">Update Task Status</h3>

          {message && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#15803D] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {isClosedOrResolved ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                This task is marked <strong className="text-[#15803D]">{task.status}</strong>.
                Final closure is verified by the municipal administrator.
              </p>
              {task.afterCleaningImageUrl && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    Submitted After-Cleaning Proof
                  </p>
                  <div className="rounded-xl overflow-hidden border border-emerald-200 aspect-[4/3]">
                    <ImageWithFallback
                      src={task.afterCleaningImageUrl}
                      alt="After cleaning proof"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">
                  After-Cleaning Proof Photograph
                </p>
                {afterPhoto ? (
                  <div className="space-y-2">
                    <div className="rounded-xl overflow-hidden border border-emerald-200 aspect-[4/3]">
                      <img src={afterPhoto} alt="After cleaning" className="w-full h-full object-cover" />
                    </div>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                    >
                      Replace photograph
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full border-2 border-dashed border-slate-300 hover:border-[#15803D] rounded-xl p-6 text-center bg-slate-50 cursor-pointer"
                  >
                    <Camera className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                    <span className="text-xs font-medium text-[#1E293B]">
                      Upload after-cleaning photo (JPG/PNG)
                    </span>
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Completion Remarks
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Describe waste cleared, vehicle dispatched, or follow-up needed..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="space-y-2.5 pt-1">
                {task.status === 'Assigned' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleMarkInProgress}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-cyan-700 text-white text-sm font-semibold hover:bg-cyan-800 cursor-pointer disabled:opacity-60"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    Mark Work as In Progress
                  </button>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMarkCompleted}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer disabled:opacity-60"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  Mark Work as Completed
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
