import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { SkipLink } from './components/ui/SkipLink';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

// Lazy-loaded pages for bundle optimization (first load JS ≤ 250 KB)
const SearchPage = lazy(() => import('./pages/citizen/SearchPage').then((m) => ({ default: m.SearchPage })));
const MedicineDetailPage = lazy(() => import('./pages/citizen/MedicineDetailPage').then((m) => ({ default: m.MedicineDetailPage })));
const NearbyPage = lazy(() => import('./pages/citizen/NearbyPage').then((m) => ({ default: m.NearbyPage })));
const PriceComparePage = lazy(() => import('./pages/citizen/PriceComparePage').then((m) => ({ default: m.PriceComparePage })));
const SchemesPage = lazy(() => import('./pages/citizen/SchemesPage').then((m) => ({ default: m.SchemesPage })));
const AffordabilityCalculatorPage = lazy(() => import('./pages/citizen/AffordabilityCalculatorPage').then((m) => ({ default: m.AffordabilityCalculatorPage })));

import { AiAssistantDrawer } from './components/ai/AiAssistantDrawer';

const PharmacyRegisterPage = lazy(() => import('./pages/pharmacy/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const PharmacyDashboardPage = lazy(() => import('./pages/pharmacy/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const PharmacyUploadPage = lazy(() => import('./pages/pharmacy/UploadPage').then((m) => ({ default: m.UploadPage })));

const VerificationQueuePage = lazy(() => import('./pages/admin/VerificationQueuePage').then((m) => ({ default: m.VerificationQueuePage })));
const ReviewerConsolePage = lazy(() => import('./pages/admin/ReviewerConsolePage').then((m) => ({ default: m.ReviewerConsolePage })));

const LoginPage = lazy(() => import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const AuthRegisterPage = lazy(() => import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const GoogleCallbackPage = lazy(() => import('./pages/auth/GoogleCallbackPage').then((m) => ({ default: m.GoogleCallbackPage })));

export const App: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-[#f4f8f7] text-slate-900">
      {/* WCAG 2.2 AA Skip Link */}
      <SkipLink targetId="main-content" />

      {/* Persistent App Header */}
      <Navbar />

      {/* Main Content Viewport */}
      <ErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex flex-col items-center justify-center">
              <LoadingSpinner size="lg" />
            </div>
          }
        >
          <Routes>
            {/* Tree 1: Anonymous Citizen Public Routes */}
            <Route path="/" element={<SearchPage />} />
            <Route path="/medicines/:id" element={<MedicineDetailPage />} />
            <Route path="/nearby" element={<NearbyPage />} />
            <Route path="/compare" element={<PriceComparePage />} />
            <Route path="/schemes" element={<SchemesPage />} />
            <Route path="/calculator" element={<AffordabilityCalculatorPage />} />

            {/* Tree 2: Pharmacy Portal Routes */}
            <Route path="/pharmacy/register" element={<PharmacyRegisterPage />} />
            <Route
              path="/pharmacy/dashboard"
              element={
                <ProtectedRoute allowedRoles={['PHARMACY_OWNER', 'PHARMACY_STAFF', 'ADMIN']}>
                  <PharmacyDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pharmacy/upload"
              element={
                <ProtectedRoute allowedRoles={['PHARMACY_OWNER', 'PHARMACY_STAFF', 'ADMIN']}>
                  <PharmacyUploadPage />
                </ProtectedRoute>
              }
            />
            <Route path="/pharmacy" element={<Navigate to="/pharmacy/dashboard" replace />} />

            {/* Tree 3: Admin & Clinical Reviewer Routes */}
            <Route
              path="/admin/verifications"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <VerificationQueuePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <ProtectedRoute allowedRoles={['CLINICAL_REVIEWER', 'ADMIN']}>
                  <ReviewerConsolePage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin" element={<Navigate to="/admin/reviews" replace />} />

            {/* Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/register" element={<AuthRegisterPage />} />
            <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />

            {/* 404 Catch-All */}
            <Route
              path="*"
              element={
                <main id="main-content" className="max-w-md mx-auto my-16 p-8 bg-white rounded-2xl border border-slate-200 text-center shadow-sm">
                  <h1 className="text-3xl font-black text-slate-900 mb-2">404</h1>
                  <p className="text-sm text-slate-600 mb-6">Page not found in MediFind directory.</p>
                  <Link
                    to="/"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 min-h-[44px]"
                  >
                    Go to Citizen Search
                  </Link>
                </main>
              }
            />
          </Routes>
        </Suspense>
      </ErrorBoundary>

      {/* Grounded Healthcare & Scheme AI Assistant */}
      <AiAssistantDrawer />

      {/* Persistent App Footer */}
      <Footer />
    </div>
  );
};

export default App;
