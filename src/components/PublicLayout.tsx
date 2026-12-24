import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { CleanCityLogo } from './CleanCityLogo';
import { useApp } from '../contexts/AppContext';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { profile } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    profile?.role === 'admin'
      ? '/admin'
      : profile?.role === 'worker'
        ? '/worker'
        : '/citizen';

  const navItems = [
    { label: 'About', to: '/about' },
    { label: 'Track', to: '/track' },
    { label: 'Explore Map', to: '/map' },
    { label: 'How It Works', to: '/#how-it-works' },
  ];

  const handleNavClick = (to: string) => {
    setMobileOpen(false);
    if (to === '/#how-it-works') {
      if (location.pathname !== '/') {
        navigate('/');
        window.setTimeout(() => {
          document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    navigate(to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <Link to="/" className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] rounded-md">
            <CleanCityLogo className="w-8 h-8" />
          </Link>

          {/* Zone 2: 4 single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {navItems.map((item) => {
              const isActive = location.pathname === item.to;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleNavClick(item.to)}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                    isActive
                      ? 'text-[#15803D] border-b-2 border-[#15803D]'
                      : 'hover:text-[#1E293B] border-b-2 border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={profile ? dashboardPath : '/login'}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#15803D]"
            >
              {profile ? 'Dashboard' : 'Sign In'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => handleNavClick(item.to)}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-slate-100">
              <Link
                to={profile ? dashboardPath : '/login'}
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center px-4 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534]"
              >
                {profile ? 'Open Dashboard' : 'Sign In'}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <CleanCityLogo className="w-8 h-8" />
              <p className="text-sm font-medium text-[#15803D] mt-3">
                Report. Resolve. Restore.
              </p>
              <p className="text-sm text-slate-600 mt-2 max-w-md leading-relaxed">
                A smart civic waste management platform built for communities and municipal
                sanitation teams to collaborate transparently across Belagavi and beyond.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B] mb-3">Platform</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/citizen/report" className="hover:text-[#15803D] transition-colors">
                    Report Garbage
                  </Link>
                </li>
                <li>
                  <Link to="/track" className="hover:text-[#15803D] transition-colors">
                    Track Complaint
                  </Link>
                </li>
                <li>
                  <Link to="/map" className="hover:text-[#15803D] transition-colors">
                    Nearby Reports Map
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#15803D] transition-colors">
                    About CleanCity
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B] mb-3">Portals</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/login" className="hover:text-[#15803D] transition-colors">
                    Citizen Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#15803D] transition-colors">
                    Create Citizen Account
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#15803D] transition-colors">
                    Municipal Admin Portal
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#15803D] transition-colors">
                    Sanitation Worker Portal
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} CleanCity Municipal Sanitation Platform.</p>
            <p>Sample demonstration localities represent Belagavi, Karnataka, India.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
