import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { TEAM_IMAGE } from '../data/sampleData';
import { BELAGAVI_LOCALITIES } from '../types';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <p className="text-sm font-medium text-[#15803D] mb-3">About CleanCity</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1E293B] tracking-tight">
              A Transparent Bridge Between Citizens and Municipal Sanitation
            </h1>
            <p className="text-base text-slate-600 mt-4 leading-relaxed">
              CleanCity gives residents a fast, verified way to report uncollected waste,
              blocked storm drains, and roadside dumping while giving municipal authorities
              accurate geospatial visibility to dispatch field crews efficiently.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-[4/3]">
              <ImageWithFallback
                src={TEAM_IMAGE}
                alt="Sanitation team inspecting segregated municipal bins"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <p className="text-xs font-mono text-[#15803D] mb-2">01.</p>
            <h2 className="text-lg font-bold text-[#1E293B]">For Citizens</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Report issues with GPS location and photos, receive status notifications, track
              progress via unique complaint IDs, and confirm resolution with feedback.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <p className="text-xs font-mono text-[#15803D] mb-2">02.</p>
            <h2 className="text-lg font-bold text-[#1E293B]">For Municipal Authorities</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Monitor ward-level hotspots, prioritize critical complaints, assign sanitation
              workers, analyze turnaround metrics, and export CSV operational reports.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <p className="text-xs font-mono text-[#15803D] mb-2">03.</p>
            <h2 className="text-lg font-bold text-[#1E293B]">For Sanitation Workers</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Access a focused queue of assigned jobs, navigate directly to GPS coordinates,
              update job status on-site, and upload after-cleaning proof photographs.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#1E293B]">
            Sample Municipal Coverage (Belagavi, Karnataka)
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Demonstration records and map presets are centered across six localities in Belagavi:
            {' '}
            {BELAGAVI_LOCALITIES.join(' · ')}. Clearly labeled sample reports are kept separate
            from live citizen submissions.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/citizen/report"
              className="px-5 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534]"
            >
              Submit a Report
            </Link>
            <Link
              to="/map"
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#1E293B] text-sm font-medium hover:bg-slate-50"
            >
              Explore Map
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
