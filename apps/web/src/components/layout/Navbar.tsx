import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Pill,
  MapPin,
  BarChart2,
  Building2,
  ShieldCheck,
  Globe,
  Menu,
  X,
  LogIn,
  LogOut,
  Calculator,
  BookOpen,
  Eye,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { setLanguage } from '../../i18n/config';
import { UserRole } from '../../types';

export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated, isDemoMode, logout, setDemoUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accessibleMode, setAccessibleMode] = useState(false);
  const location = useLocation();

  const toggleAccessibleMode = () => {
    setAccessibleMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('accessible-mode');
      } else {
        document.documentElement.classList.remove('accessible-mode');
      }
      return next;
    });
  };

  const currentLang = i18n.language === 'hi' ? 'hi' : 'en';

  const toggleLanguage = () => {
    const nextLang = currentLang === 'en' ? 'hi' : 'en';
    setLanguage(nextLang);
  };

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const linkClass = (path: string) =>
    `inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-2 text-xs lg:text-sm font-semibold rounded-xl min-h-[40px] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 ${
      isActive(path)
        ? 'bg-emerald-600 text-white shadow-sm'
        : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/80'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-950/10 bg-white/90 backdrop-blur-md shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl p-1 min-h-[44px]"
              aria-label="MediFind Homepage"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"
                    fill="currentColor"
                    fillOpacity="0.95"
                  />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight text-slate-900 leading-none">
                  Medi<span className="text-emerald-600">Find</span>
                </span>
                <span className="text-[10px] text-teal-800/75 font-semibold hidden xl:inline mt-0.5">
                  {t('common.appTagline')}
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Main Navigation"
            className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-2xl border border-slate-200/70"
          >
            <Link to="/" className={linkClass('/')}>
              <Pill className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav.search')}</span>
            </Link>

            <Link to="/nearby" className={linkClass('/nearby')}>
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav.nearby')}</span>
            </Link>

            <Link to="/compare" className={linkClass('/compare')}>
              <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav.compare')}</span>
            </Link>

            <Link to="/calculator" className={linkClass('/calculator')}>
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Basket</span>
            </Link>

            <Link to="/schemes" className={linkClass('/schemes')}>
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Schemes</span>
            </Link>

            <Link to="/pharmacy/dashboard" className={linkClass('/pharmacy')}>
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav.pharmacyPortal')}</span>
            </Link>

            <Link to="/admin/reviews" className={linkClass('/admin')}>
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav.reviewerConsole')}</span>
            </Link>
          </nav>

          {/* Right Controls: Language & Auth */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {/* Low-Literacy / Accessibility Mode Toggle */}
            <button
              onClick={toggleAccessibleMode}
              aria-label="Toggle Large Text / High Contrast Accessible Mode"
              className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-bold rounded-xl min-h-[40px] min-w-[40px] transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                accessibleMode
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="Toggle Large Text / Low-Literacy Mode"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>Aa{accessibleMode ? ' On' : ''}</span>
            </button>

            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              aria-label={`Switch language to ${currentLang === 'en' ? 'Hindi' : 'English'}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/60 rounded-xl min-h-[40px] min-w-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>{currentLang === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>

            {/* Demo Role Quick Switcher (only when VITE_DEMO_MODE=true) */}
            {isDemoMode && (
              <div className="relative group">
                <select
                  aria-label="Demo Role Switcher"
                  value={user?.role || ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      setDemoUser(e.target.value as UserRole);
                    }
                  }}
                  className="text-xs bg-emerald-50/90 text-emerald-900 border border-emerald-200 rounded-xl px-2.5 py-2 font-semibold min-h-[40px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <option value="">Role (Demo)</option>
                  <option value="CITIZEN">Citizen</option>
                  <option value="PHARMACY_OWNER">Pharmacy</option>
                  <option value="CLINICAL_REVIEWER">Reviewer</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            )}

            {/* Auth status */}
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 hidden xl:inline max-w-[110px] truncate font-semibold">
                  {user.fullName}
                </span>
                <button
                  onClick={logout}
                  aria-label={t('nav.logout')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('nav.logout')}</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 rounded-xl min-h-[40px] shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('nav.login')}</span>
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={toggleLanguage}
              aria-label="Toggle language"
              className="p-2 text-slate-700 hover:text-emerald-700 min-h-[44px] min-w-[44px] flex items-center justify-center font-bold text-xs"
            >
              {currentLang === 'en' ? 'हि' : 'EN'}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle main menu"
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Menu className="w-6 h-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <Pill className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>{t('nav.search')}</span>
          </Link>

          <Link
            to="/nearby"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <MapPin className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>{t('nav.nearby')}</span>
          </Link>

          <Link
            to="/compare"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <BarChart2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>{t('nav.compare')}</span>
          </Link>

          <Link
            to="/calculator"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <Calculator className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>Calculator</span>
          </Link>

          <Link
            to="/schemes"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <BookOpen className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>Schemes</span>
          </Link>

          <Link
            to="/pharmacy/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <Building2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>{t('nav.pharmacyPortal')}</span>
          </Link>

          <Link
            to="/admin/reviews"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <ShieldCheck className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>{t('nav.reviewerConsole')}</span>
          </Link>

          <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
            {isAuthenticated && user ? (
              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-red-50 text-red-700 font-semibold min-h-[44px]"
              >
                <LogOut className="w-5 h-5" aria-hidden="true" />
                <span>{t('nav.logout')}</span>
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-emerald-600 text-white font-semibold min-h-[44px]"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span>{t('nav.login')}</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
