import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogIn, Sparkles, Building2, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login, setDemoUser, isDemoMode } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setAuthError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemo = (role: UserRole) => {
    if (!isDemoMode) return;
    setDemoUser(role);
    if (role === 'PHARMACY_OWNER') {
      navigate('/pharmacy/dashboard');
    } else if (role === 'CLINICAL_REVIEWER') {
      navigate('/admin/reviews');
    } else if (role === 'ADMIN') {
      navigate('/admin/verifications');
    } else {
      navigate('/');
    }
  };

  return (
    <main id="main-content" className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <LogIn className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            {t('auth.signInTitle')}
          </h1>
          <p className="text-xs text-slate-500">
            Sign in to manage pharmacy inventory, verify equivalence, or save medicines.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
          >
            {authError}
          </div>
        )}

        {/* Demo Quick Logins Ribbon (only enabled when VITE_DEMO_MODE=true) */}
        {isDemoMode && (
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
            <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider block text-center">
              ⚡ Quick Demo Logins (Demo Mode Active)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo('PHARMACY_OWNER')}
                className="px-2.5 py-2 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors min-h-[44px] flex items-center justify-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Pharmacy Owner</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('CLINICAL_REVIEWER')}
                className="px-2.5 py-2 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors min-h-[44px] flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Reviewer</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('ADMIN')}
                className="px-2.5 py-2 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors min-h-[44px] flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('CITIZEN')}
                className="px-2.5 py-2 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors min-h-[44px] flex items-center justify-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Citizen</span>
              </button>
            </div>
          </div>
        )}

        {/* Regular Sign-in Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="loginEmail" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {t('auth.email')}
            </label>
            <input
              id="loginEmail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. owner@sanjeevani.com"
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="loginPassword" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {t('auth.password')}
            </label>
            <input
              id="loginPassword"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow transition-colors min-h-[44px] min-w-[44px] disabled:opacity-50"
          >
            <span>{isSubmitting ? t('common.loading') : t('auth.signInButton')}</span>
          </button>
        </form>

        {/* Register Links */}
        <div className="pt-4 border-t border-slate-100 text-center space-y-2 text-xs text-slate-600">
          <div>
            <Link to="/pharmacy/register" className="font-semibold text-emerald-700 hover:underline min-h-[44px] inline-flex items-center">
              Register a New Pharmacy Account
            </Link>
          </div>
          <div>
            <Link to="/auth/register" className="font-semibold text-slate-700 hover:underline min-h-[44px] inline-flex items-center">
              Create Citizen Account
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};
