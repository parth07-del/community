import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, CheckCircle2, MapPin, SearchCheck, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useApp } from '../contexts/AppContext';
import {
  HERO_IMAGE,
  PHOTO_BIN,
  PHOTO_CLEANED,
  TEAM_IMAGE,
} from '../data/sampleData';

export function LandingPage() {
  const { publicReports, authMode } = useApp();

  const stats = useMemo(() => {
    const total = publicReports.length;
    const resolved = publicReports.filter(
      (r) => r.status === 'Resolved' || r.status === 'Closed'
    ).length;
    const active = publicReports.filter(
      (r) => r.status === 'Assigned' || r.status === 'In Progress'
    ).length;
    const localities = new Set(publicReports.map((r) => r.locality)).size;
    return { total, resolved, active, localities };
  }, [publicReports]);

  const howItWorks = [
    {
      num: '01',
      title: 'Capture',
      desc: 'Take a clear photograph of uncollected garbage, overflowing bins, or roadside dumping.',
      icon: Camera,
    },
    {
      num: '02',
      title: 'Report',
      desc: 'Submit your complaint with GPS coordinates, street landmark, and AI-assisted categorization.',
      icon: MapPin,
    },
    {
      num: '03',
      title: 'Track',
      desc: 'Follow your unique complaint ID across every stage from verification to active cleanup.',
      icon: SearchCheck,
    },
    {
      num: '04',
      title: 'Resolve',
      desc: 'Municipal workers clear the site, upload proof photographs, and you confirm the outcome.',
      icon: CheckCircle2,
    },
  ];

  return (
    <PublicLayout>
      {/* Hero Split Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#15803D] mb-4">
              Belagavi Smart Sanitation Initiative · Report. Resolve. Restore.
            </p>
            <h1 className="text-[clamp(2.25rem,4vw,3.75rem)] font-bold tracking-tight leading-[1.08] text-[#1E293B]">
              Together, Let&apos;s Build a Cleaner City.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Report uncollected garbage, track sanitation complaints, and help your municipality
              create cleaner and healthier communities.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/citizen/report"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap"
              >
                Report Garbage
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-[#1E293B] text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Track Complaint
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 px-4 py-3 text-[#15803D] text-sm font-medium hover:underline underline-offset-4 whitespace-nowrap"
              >
                Explore Map
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <ImageWithFallback
                src={HERO_IMAGE}
                alt="Clean tree-lined smart city boulevard with segregated recycling bins in golden hour sunlight"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
                fallbackLabel="CleanCity boulevard"
              />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Statistics Strip */}
        <div className="mt-10 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Sanitation Platform Summary
            </h2>
            <p className="text-xs text-slate-500">
              {authMode === 'live'
                ? 'Aggregated from live database records'
                : 'Based on Belagavi sample demonstration records'}
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#1E293B] font-mono tabular-nums">
                {stats.total}
              </p>
              <p className="text-sm text-slate-600 mt-1">Total Reported Cases</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#15803D] font-mono tabular-nums">
                {stats.resolved}
              </p>
              <p className="text-sm text-slate-600 mt-1">Resolved &amp; Closed</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-orange-600 font-mono tabular-nums">
                {stats.active}
              </p>
              <p className="text-sm text-slate-600 mt-1">Active Cleaning Crews</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#1E293B] font-mono tabular-nums">
                {stats.localities}
              </p>
              <p className="text-sm text-slate-600 mt-1">Localities Covered</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            How CleanCity Works
          </h2>
          <p className="text-base text-slate-600 mt-2">
            A straightforward four-step workflow connecting residents, municipal supervisors,
            and field sanitation teams.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {howItWorks.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-mono text-sm font-semibold text-[#15803D] tabular-nums">
                      {step.num}.
                    </span>
                    <Icon className="w-5 h-5 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-[#1E293B]">{step.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Features Asymmetric Bento Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
            Built for Real Municipal Operations
          </h2>
          <p className="text-base text-slate-600 mt-2">
            Designed around accountability, privacy protection, and fast field coordination.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
            <div className="p-7 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#15803D] mb-2">
                01. AI-Assisted Intake
              </p>
              <h3 className="text-xl font-bold text-[#1E293B]">
                Instant Waste Classification &amp; Routing
              </h3>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Uploaded street photographs are inspected server-side using Google Gemini to
                suggest the waste category, write a concise dispatch description, estimate priority,
                and route complaints to the right sanitation wing. Citizens can always review or
                adjust the suggestion before submitting.
              </p>
            </div>
            <div className="relative min-h-[240px]">
              <ImageWithFallback
                src={TEAM_IMAGE}
                alt="Municipal sanitation team inspecting segregated recycling bins"
                className="w-full h-full object-cover md:absolute md:inset-0"
              />
            </div>
          </div>

          <div className="bg-[#15803D] text-white rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-200 mb-2">
                02. Privacy-Safe Maps
              </p>
              <h3 className="text-xl font-bold">OpenStreetMap Hotspot Tracking</h3>
              <p className="text-sm text-emerald-50/90 mt-3 leading-relaxed">
                Citizens explore public sanitation pins filtered by category and status with zero
                personal contact details exposed. Administrators monitor high-frequency localities
                with hotspot overlays.
              </p>
            </div>
            <Link
              to="/map"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline underline-offset-4"
            >
              Open Live Map
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7">
            <p className="text-xs font-medium text-[#15803D] mb-2">
              03. Role-Based Workspaces
            </p>
            <h3 className="text-lg font-bold text-[#1E293B]">
              Dedicated Citizen, Admin &amp; Worker Portals
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Citizens track their own reports and confirm resolution; administrators verify,
              assign crews, and export CSV analytics; workers update only their assigned tasks
              with after-cleaning proof.
            </p>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-lg">
              <p className="text-xs font-medium text-[#15803D] mb-2">
                04. Security &amp; Auditability
              </p>
              <h3 className="text-lg font-bold text-[#1E293B]">
                Every Status Change Recorded &amp; Verified
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Role-enforced Firestore rules isolate private profiles from public map data, prevent
                unauthorized role changes, and maintain an immutable status transition log from
                initial submission to final closure.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-3 text-[#15803D]">
              <ShieldCheck className="w-10 h-10" strokeWidth={1.6} />
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-[#1E293B]">6-Stage Lifecycle</p>
                <p>Submitted to Closed</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Environmental Awareness Before / After Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#15803D] mb-2">
                Community Accountability
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">
                Visual Proof From Report to Restoration
              </h2>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Waste segregation at source keeps dry plastic and wet organic waste out of storm
                drains and open corners. When sanitation teams complete a cleanup, uploading an
                after-cleaning photograph lets both supervisors and citizens confirm the result.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] transition-colors"
                >
                  Join as a Citizen
                </Link>
                <Link
                  to="/about"
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#1E293B] text-sm font-medium hover:bg-slate-50 transition-colors"
                >
                  Learn More
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
                  <ImageWithFallback
                    src={PHOTO_BIN}
                    alt="Overflowing public garbage bin before cleanup"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs font-medium text-slate-600 mt-2">
                  Before · Reported overflowing street bin
                </p>
              </div>
              <div>
                <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3]">
                  <ImageWithFallback
                    src={PHOTO_CLEANED}
                    alt="Clean neighborhood street corner with segregated dry and wet waste bins"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs font-medium text-[#15803D] mt-2">
                  After · Cleared curb with segregated bins
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
