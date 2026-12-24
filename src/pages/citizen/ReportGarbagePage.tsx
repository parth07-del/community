import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Navigation,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LeafletMap } from '../../components/LeafletMap';
import { useApp } from '../../contexts/AppContext';
import { compressImage, validateImageFile } from '../../lib/media';
import {
  BELAGAVI_LOCALITIES,
  COMPLAINT_PRIORITIES,
  DEPARTMENT_BY_CATEGORY,
  LOCALITY_COORDS,
  WASTE_CATEGORIES,
  type AIWasteAnalysis,
  type BelagaviLocality,
  type Complaint,
  type ComplaintPriority,
  type WasteCategory,
} from '../../types';

export function ReportGarbagePage() {
  const { profile, submitComplaint } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultLocality = (
    BELAGAVI_LOCALITIES.includes(profile?.area as BelagaviLocality)
      ? profile?.area
      : 'Tilakwadi'
  ) as BelagaviLocality;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WasteCategory>('Household Garbage');
  const [description, setDescription] = useState('');
  const [locality, setLocality] = useState<string>(defaultLocality);
  const [address, setAddress] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [department, setDepartment] = useState<string>(
    DEPARTMENT_BY_CATEGORY['Household Garbage']
  );
  const [reportedAt, setReportedAt] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });

  // Image state
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('');
  const [imageError, setImageError] = useState('');

  // AI state
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AIWasteAnalysis | null>(null);
  const [aiError, setAiError] = useState('');

  // Location state
  const [coords, setCoords] = useState<[number, number]>(LOCALITY_COORDS[defaultLocality]);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [locating, setLocating] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);

  const handleCategoryChange = (next: WasteCategory) => {
    setCategory(next);
    setDepartment(DEPARTMENT_BY_CATEGORY[next]);
  };

  const handleLocalityChange = (next: string) => {
    setLocality(next);
    if (next in LOCALITY_COORDS) {
      setCoords(LOCALITY_COORDS[next as BelagaviLocality]);
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');
    setAiError('');
    setAiResult(null);

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setImageError(validationErr);
      e.target.value = '';
      return;
    }

    try {
      const processed = await compressImage(file);
      setImageDataUrl(processed.dataUrl);
      setImageBase64(processed.base64);
      setImageMimeType(processed.mimeType);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleRemoveImage = () => {
    setImageDataUrl('');
    setImageBase64('');
    setImageMimeType('');
    setAiResult(null);
    setAiError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyzeWithAI = async () => {
    if (!imageBase64 || !imageMimeType) return;
    setAnalyzing(true);
    setAiError('');
    try {
      const response = await fetch('/api/ai/analyze-waste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType: imageMimeType }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'AI analysis failed.');
      }
      const analysis = data as AIWasteAnalysis;
      setAiResult(analysis);
      setCategory(analysis.category);
      setPriority(analysis.priority);
      setDepartment(analysis.department);
      if (!description.trim() && analysis.description) {
        setDescription(analysis.description);
      }
      if (!title.trim()) {
        setTitle(`${analysis.category} reported in ${locality}`);
      }
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to reach AI waste classification service.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported in this browser. Click the map to select manually.');
      return;
    }
    setLocating(true);
    setGpsStatus('Capturing GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords([lat, lng]);
        setGpsStatus(
          `GPS captured: ${lat.toFixed(5)}, ${lng.toFixed(5)} (accuracy ±${Math.round(
            pos.coords.accuracy
          )}m).`
        );
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus(
            'Location permission denied. Click directly on the map below to set the exact garbage location.'
          );
        } else {
          setGpsStatus(
            'Could not determine GPS position. Please pin the location manually on the map.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError('');

    if (title.trim().length < 3) {
      setSubmitError('Please enter a brief complaint title (at least 3 characters).');
      return;
    }
    if (description.trim().length < 5) {
      setSubmitError('Please describe the sanitation problem (at least 5 characters).');
      return;
    }
    if (address.trim().length < 3) {
      setSubmitError('Please enter the street or nearby landmark.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitComplaint({
        title,
        category,
        description,
        imageDataUrl: imageDataUrl || undefined,
        latitude: coords[0],
        longitude: coords[1],
        address,
        locality,
        priority,
        department,
        aiSummary: aiResult?.description,
      });
      setSubmittedComplaint(created);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedComplaint) {
    return (
      <DashboardLayout
        role="citizen"
        title="Complaint Submitted"
        subtitle="Your sanitation report has been logged."
      >
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#15803D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-[#1E293B]">Report Registered</h2>
          <p className="text-sm text-slate-600">
            Save your unique complaint tracking ID to check status updates anytime.
          </p>
          <div className="inline-block px-5 py-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Complaint ID</p>
            <p className="text-xl font-mono font-bold text-[#15803D] mt-0.5 tabular-nums">
              {submittedComplaint.complaintId}
            </p>
          </div>
          <div className="text-xs text-slate-600 space-y-1">
            <p>
              {submittedComplaint.category} · {submittedComplaint.locality} · Status:{' '}
              <span className="font-semibold text-orange-700">Submitted</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/citizen/track/${submittedComplaint.complaintId}`}
              className="px-5 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534]"
            >
              Track This Complaint
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedComplaint(null);
                setTitle('');
                setDescription('');
                setAddress('');
                handleRemoveImage();
              }}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#1E293B] text-sm font-medium hover:bg-slate-50 cursor-pointer"
            >
              Report Another Issue
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="citizen"
      title="Report Garbage"
      subtitle="Upload a photo, pin the GPS location, and dispatch a sanitation report."
    >
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          {submitError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Photo upload + Gemini AI classification */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#1E293B]">
                Photograph of Garbage Location
              </label>
              <span className="text-xs text-slate-500">JPG, JPEG, PNG · Max 5 MB</span>
            </div>

            {!imageDataUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-300 hover:border-[#15803D] rounded-xl p-8 text-center transition-colors cursor-pointer bg-slate-50/70"
              >
                <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-[#1E293B]">
                  Click to upload photograph
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Uploading a clear photo enables Gemini AI waste classification
                </p>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-slate-200 aspect-[16/10] bg-slate-100">
                  <img
                    src={imageDataUrl}
                    alt="Uploaded waste preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAnalyzeWithAI}
                    disabled={analyzing}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#15803D] text-white text-xs sm:text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {analyzing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {analyzing ? 'Analyzing with Gemini...' : 'Analyze with Gemini AI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-medium text-[#1E293B] hover:bg-slate-50 cursor-pointer"
                  >
                    Replace Photo
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              onChange={handleImageSelect}
              className="hidden"
            />

            {imageError && <p className="text-xs text-red-700">{imageError}</p>}
            {aiError && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {aiError} You can still select the category and submit manually.
              </div>
            )}

            {aiResult && (
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <p className="text-xs font-semibold text-[#15803D]">
                  Gemini AI Inspection Result (Editable below)
                </p>
                <p className="text-sm text-[#1E293B]">{aiResult.description}</p>
                <p className="text-xs text-slate-600">
                  Suggested: <strong className="text-[#1E293B]">{aiResult.category}</strong> ·{' '}
                  Priority: <strong className="text-[#1E293B]">{aiResult.priority}</strong> ·{' '}
                  Department: <strong className="text-[#1E293B]">{aiResult.department}</strong>
                </p>
                {!aiResult.isWasteDetected && (
                  <p className="text-xs text-amber-800 font-medium pt-1">
                    Note: The model did not clearly detect garbage in this photo. Please verify the image before submitting.
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="rep-title" className="block text-sm font-medium text-[#1E293B] mb-1">
              Complaint Title
            </label>
            <input
              id="rep-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Overflowing municipal bin near RPD Circle"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rep-category" className="block text-sm font-medium text-[#1E293B] mb-1">
                Garbage Category
              </label>
              <select
                id="rep-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as WasteCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
              >
                {WASTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rep-priority" className="block text-sm font-medium text-[#1E293B] mb-1">
                Suggested Priority
              </label>
              <select
                id="rep-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rep-desc" className="block text-sm font-medium text-[#1E293B] mb-1">
              Problem Description
            </label>
            <textarea
              id="rep-desc"
              required
              rows={3}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the volume of waste, duration uncollected, and any blockage or health hazard..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rep-locality" className="block text-sm font-medium text-[#1E293B] mb-1">
                Area / Locality
              </label>
              <select
                id="rep-locality"
                value={locality}
                onChange={(e) => handleLocalityChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
              >
                {BELAGAVI_LOCALITIES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rep-time" className="block text-sm font-medium text-[#1E293B] mb-1">
                Date &amp; Time Observed
              </label>
              <input
                id="rep-time"
                type="datetime-local"
                value={reportedAt}
                onChange={(e) => setReportedAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rep-address" className="block text-sm font-medium text-[#1E293B] mb-1">
              Street or Nearby Landmark
            </label>
            <input
              id="rep-address"
              type="text"
              required
              maxLength={280}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 2nd Cross, Congress Road, opposite corner bakery"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Routing wing: <span className="font-medium text-[#1E293B]">{department}</span>
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </div>

        {/* Location Pinning Map */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#1E293B]">Pin Location</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Use GPS or click on the map to adjust coordinates.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[#15803D] text-xs font-semibold hover:bg-emerald-100 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Navigation className="w-3.5 h-3.5" />
              )}
              Use My Location
            </button>
          </div>

          <LeafletMap
            pickMode
            pickedCoords={coords}
            center={coords}
            zoom={15}
            heightClass="h-[340px]"
            onPickLocation={(lat, lng) => {
              setCoords([lat, lng]);
              setGpsStatus(`Manual pin placed: ${lat.toFixed(5)}, ${lng.toFixed(5)}.`);
            }}
          />

          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
              Coordinates
            </span>
            <span className="font-mono tabular-nums text-[#1E293B]">
              {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
            </span>
          </div>

          {gpsStatus && <p className="text-xs text-slate-600 leading-relaxed">{gpsStatus}</p>}
        </div>
      </form>
    </DashboardLayout>
  );
}
