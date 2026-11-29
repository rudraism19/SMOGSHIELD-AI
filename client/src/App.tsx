import React, { Suspense, lazy } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AppErrorBoundary } from '@/components/shared/ErrorBoundary';
import { AppProvider } from '@/context/AppContext';
import { LandingPage } from '@/pages/LandingPage';

// Lazy-load secondary & chart-heavy pages for 8GB/low-bandwidth performance
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AssistantPage = lazy(() =>
  import('@/pages/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);
const FamilyProfilePage = lazy(() =>
  import('@/pages/FamilyProfilePage').then((m) => ({ default: m.FamilyProfilePage }))
);
const DailyRoutinePage = lazy(() =>
  import('@/pages/DailyRoutinePage').then((m) => ({ default: m.DailyRoutinePage }))
);
const IndoorAirLabPage = lazy(() =>
  import('@/pages/IndoorAirLabPage').then((m) => ({ default: m.IndoorAirLabPage }))
);
const AlternativesPage = lazy(() =>
  import('@/pages/AlternativesPage').then((m) => ({ default: m.AlternativesPage }))
);
const CommunityHubPage = lazy(() =>
  import('@/pages/CommunityHubPage').then((m) => ({ default: m.CommunityHubPage }))
);
const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const AlertsSettingsPage = lazy(() =>
  import('@/pages/AlertsSettingsPage').then((m) => ({ default: m.AlertsSettingsPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="space-y-4 py-8" aria-busy="true" aria-label="Loading module">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-muted" />
      <div className="h-44 animate-pulse rounded-2xl bg-muted" />
      <div className="h-44 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/family" element={<FamilyProfilePage />} />
          <Route path="/routine" element={<DailyRoutinePage />} />
          <Route path="/indoor-lab" element={<IndoorAirLabPage />} />
          <Route path="/alternatives" element={<AlternativesPage />} />
          <Route path="/community" element={<CommunityHubPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/alerts" element={<AlertsSettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AppProvider>
      </MotionConfig>
    </AppErrorBoundary>
  );
}
