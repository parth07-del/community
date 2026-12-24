import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  SearchCheck,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { CleanCityLogo } from './CleanCityLogo';
import { useApp } from '../contexts/AppContext';
import type { UserRole } from '../types';

interface NavEntry {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function DashboardLayout({
  role,
  title,
  subtitle,
  children,
}: {
  role: UserRole;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { profile, authMode, unreadCount, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const citizenNav: NavEntry[] = [
    { label: 'Dashboard', to: '/citizen', icon: LayoutDashboard },
    { label: 'Report Garbage', to: '/citizen/report', icon: FilePlus2 },
    { label: 'My Complaints', to: '/citizen/complaints', icon: ClipboardList },
    { label: 'Track Complaint', to: '/citizen/track', icon: SearchCheck },
    { label: 'Nearby Map', to: '/citizen/map', icon: Map },
    { label: 'Notifications', to: '/citizen/notifications', icon: Bell, badge: unreadCount },
    { label: 'Profile', to: '/citizen/profile', icon: User },
  ];

  const adminNav: NavEntry[] = [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard },
    { label: 'Complaints', to: '/admin/complaints', icon: ClipboardList },
    { label: 'Workers', to: '/admin/workers', icon: Users },
    { label: 'City Map', to: '/admin/map', icon: Map },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Profile & Setup', to: '/admin/profile', icon: User },
  ];

  const workerNav: NavEntry[] = [
    { label: 'Dashboard', to: '/worker', icon: LayoutDashboard },
    { label: 'Assigned Tasks', to: '/worker/tasks', icon: Wrench },
  ];

  const navItems =
    role === 'admin' ? adminNav : role === 'worker' ? workerNav : citizenNav;

  const roleLabel =
    role === 'admin'
      ? 'Municipal Authority'
      : role === 'worker'
        ? 'Sanitation Worker'
        : 'Citizen Portal';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderNav = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      <div className="px-3 pb-2 text-xs font-medium text-slate-400">
        {roleLabel}
      </div>
      {navItems.map((item) => {
        const Icon = item.icon;
        const isExactRoot =
          item.to === '/citizen' || item.to === '/admin' || item.to === '/worker';
        const isActive = isExactRoot
          ? location.pathname === item.to
          : location.pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#15803D] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {item.badge && item.badge > 0 ? (
              <span
                className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded-md tabular-nums ${
                  isActive ? 'bg-white/20 text-white' : 'bg-orange-100 text-orange-800'
                }`}
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-[#1E293B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
          <Link to="/" className="focus-visible:outline-none">
            <CleanCityLogo className="w-7 h-7" />
          </Link>
        </div>

        {renderNav()}

        <div className="p-4 border-t border-slate-200 space-y-2 shrink-0">
          <div className="px-2 py-1">
            <p className="text-sm font-semibold text-[#1E293B] truncate">
              {profile?.fullName || 'User'}
            </p>
            <p className="text-xs text-slate-500 truncate">{profile?.email}</p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-[#1E293B] transition-colors"
          >
            <Home className="w-4 h-4" />
            Public Home
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <CleanCityLogo className="w-7 h-7" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNav()}
            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#1E293B] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block text-xs text-slate-500 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {authMode === 'demo' && (
              <span className="text-xs font-medium text-amber-800 whitespace-nowrap">
                Demo dataset
              </span>
            )}
            {role === 'citizen' && (
              <Link
                to="/citizen/report"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] text-white text-xs sm:text-sm font-medium hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-4 h-4" />
                Report Garbage
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
