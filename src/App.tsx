import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './contexts/AppContext';
import { LandingPage } from './pages/LandingPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { NearbyMapView } from './pages/PublicMapPage';
import { TrackComplaintPage } from './pages/TrackComplaintPage';
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { ReportGarbagePage } from './pages/citizen/ReportGarbagePage';
import {
  CitizenComplaintsPage,
  CitizenNotificationsPage,
  CitizenProfilePage,
} from './pages/citizen/CitizenComplaintsAndNotifications';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminComplaintsPage } from './pages/admin/AdminComplaintsPage';
import { AdminMapPage, AdminWorkersPage } from './pages/admin/AdminWorkersAndMap';
import { AdminAnalyticsPage, AdminProfilePage } from './pages/admin/AdminAnalyticsAndProfile';
import {
  WorkerDashboard,
  WorkerTaskDetailPage,
  WorkerTasksPage,
} from './pages/worker/WorkerPages';
import type { UserRole } from './types';

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactElement;
}) {
  const { authReady, profile } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#15803D]" />
          Loading CleanCity...
        </div>
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(profile.role)) {
    const fallback =
      profile.role === 'admin'
        ? '/admin'
        : profile.role === 'worker'
          ? '/worker'
          : '/citizen';
    return <Navigate to={fallback} replace />;
  }

  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/map" element={<NearbyMapView />} />
            <Route path="/track" element={<TrackComplaintPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Citizen routes */}
            <Route
              path="/citizen"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <CitizenDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/report"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <ReportGarbagePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/complaints"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <CitizenComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/track"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <TrackComplaintPage embeddedInCitizen />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/track/:complaintId"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <TrackComplaintPage embeddedInCitizen />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/map"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <NearbyMapView embeddedInCitizen />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/notifications"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <CitizenNotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/profile"
              element={
                <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                  <CitizenProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Municipal Admin routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/workers"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminWorkersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/map"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminMapPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/profile"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Sanitation Worker routes */}
            <Route
              path="/worker"
              element={
                <ProtectedRoute allowedRoles={['worker', 'admin']}>
                  <WorkerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/tasks"
              element={
                <ProtectedRoute allowedRoles={['worker', 'admin']}>
                  <WorkerTasksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/tasks/:complaintId"
              element={
                <ProtectedRoute allowedRoles={['worker', 'admin']}>
                  <WorkerTaskDetailPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
