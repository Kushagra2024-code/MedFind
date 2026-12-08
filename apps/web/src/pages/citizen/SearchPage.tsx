import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Mic,
  ArrowRight,
  TrendingDown,
  Sparkles,
  ShieldCheck,
  Building2,
  AlertCircle,
  Camera,
  Radio,
  Calculator,
  MapPin,
  BookOpen,
  Languages,
  Pill,
} from 'lucide-react';
import { useSearch } from '../../hooks/useSearch';
import { PriceCell } from '../../components/ui/PriceCell';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { StripOcrModal } from '../../components/ocr/StripOcrModal';
import { MissingMedicineModal } from '../../components/citizen/MissingMedicineModal';

const POPULAR_SEARCHES = ['Dolo 650', 'Augmentin 625', 'Metformin 500', 'Telmisartan 40', 'Pantocid 40'];

export const SearchPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';

  const [inputVal, setInputVal] = useState(queryParam);
  const [isListening, setIsListening] = useState(false);
  const [ocrModalOpen, setOcrModalOpen] = useState(false);
  const [isMissingModalOpen, setIsMissingModalOpen] = useState(false);

  // Sync state if queryParam changes via browser navigation
  useEffect(() => {
    setInputVal(queryParam);
  }, [queryParam]);

  const { data, isLoading, isError, error } = useSearch(queryParam);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputVal.trim()) {
      setSearchParams({ q: inputVal.trim() });
    }
  };

  const handlePopularClick = (term: string) => {
    setInputVal(term);
    setSearchParams({ q: term });
  };

  const startVoiceSearch = () => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      try {
        const SpeechRecognition =
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        setIsListening(true);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInputVal(transcript);
          setSearchParams({ q: transcript });
          setIsListening(false);
        };
        recognition.onerror = () => {
          setIsListening(false);
        };
        recognition.onend = () => {
          setIsListening(false);
        };
        recognition.start();
      } catch {
        setIsListening(false);
      }
    } else {
      // Fallback demonstration
      setIsListening(true);
      setTimeout(() => {
        setInputVal('Augmentin 625');
        setSearchParams({ q: 'Augmentin 625' });
        setIsListening(false);
      }, 1200);
    }
  };

  return (
    <main id="main-content" className="flex-1 pb-16">
      {/* Deep Teal Medical Hero */}
      <section className="bg-medical-hero text-white pt-10 pb-14 sm:pt-14 sm:pb-16 relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
          {/* Trust Pills Row */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm text-emerald-100 text-xs font-semibold border border-white/15">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>Govt. PMBJP &amp; NPPA Aligned</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm text-emerald-100 text-xs font-semibold border border-white/15">
              <Languages className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>Dual Bilingual: English / हिन्दी</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm text-emerald-100 text-xs font-semibold border border-white/15">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>Verified by Licensed Pharmacists</span>
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.15] mb-4 text-white">
            {t('searchPage.heroTitle')}
          </h1>

          <p className="text-sm sm:text-lg text-emerald-100/90 max-w-2xl mx-auto mb-8 leading-relaxed font-medium">
            {t('searchPage.heroSubtitle')}
          </p>

          {/* Elevated Floating Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search Medicine Database"
            className="relative max-w-3xl mx-auto"
          >
            <div className="flex items-center rounded-2xl bg-white shadow-elevated border border-white/80 focus-within:ring-4 focus-within:ring-emerald-400/40 transition-all p-1.5 sm:p-2">
              <div className="pl-3 pr-2 text-emerald-600">
                <Search className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
              </div>

              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder={t('common.searchPlaceholder')}
                aria-label={t('common.searchPlaceholder')}
                className="w-full bg-transparent px-2 py-2.5 sm:py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base font-medium"
              />

              {/* Multimodal Rx / Strip OCR Scan Button */}
              <button
                type="button"
                onClick={() => setOcrModalOpen(true)}
                aria-label="Scan Medicine Strip or Prescription Photo"
                title="Scan Rx / Blister Strip (Gemini Vision)"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors min-h-[44px] text-xs font-bold shrink-0 mr-1"
              >
                <Camera className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span className="hidden sm:inline">Scan Rx</span>
              </button>

              {/* Voice Search Button */}
              <button
                type="button"
                onClick={startVoiceSearch}
                aria-label="Voice Search"
                className={`p-2.5 rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center ${
                  isListening ? 'animate-pulse text-red-600 bg-red-50' : ''
                }`}
              >
                <Mic className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Search Submit Button */}
              <button
                type="submit"
                className="ml-1 sm:ml-1.5 inline-flex items-center justify-center px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-sm sm:text-base shadow-sm transition-all min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 shrink-0"
              >
                <span>{t('common.search')}</span>
              </button>
            </div>
          </form>

          {/* Popular searches pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-emerald-200/90 font-semibold">{t('searchPage.popularSearches')}</span>
            {POPULAR_SEARCHES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handlePopularClick(item)}
                className="px-3 py-1.5 rounded-full bg-white/10 text-white border border-white/20 hover:bg-white hover:text-emerald-900 transition-all font-semibold min-h-[36px] flex items-center backdrop-blur-sm"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results / Feature Showcase Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8" aria-live="polite">
        {isLoading && (
          <div className="py-12 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-200 shadow-card">
            <LoadingSpinner size="lg" />
            <p className="text-sm text-slate-600 font-medium mt-3">
              Searching medicine catalog and clinical equivalence graphs...
            </p>
          </div>
        )}

        {isError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-sm">Failed to search medicines</p>
              <p className="text-xs text-red-700 mt-1">{error?.message || 'Please check your connection and try again.'}</p>
            </div>
          </div>
        )}

        {!isLoading && queryParam && data?.medicines && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {t('searchPage.resultsFound', { count: data.medicines.length, query: queryParam })}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setInputVal('');
                  setSearchParams({});
                }}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
              >
                Clear search
              </button>
            </div>

            {data.medicines.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 shadow-card space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                  <Radio className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-800 mb-1">{t('searchPage.noResults')}</p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">{t('searchPage.noResultsHint')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMissingModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-colors"
                >
                  <Radio className="w-4 h-4" />
                  <span>Broadcast Missing Request for "{queryParam}"</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {data.medicines.map((medicine) => (
                  <article
                    key={medicine.id}
                    className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200/90 shadow-card hover:border-emerald-400 hover:shadow-elevated transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Pill className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                            {medicine.name}
                          </h3>
                          {medicine.isPmbjp && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Jan Aushadhi PMBJP
                            </span>
                          )}
                          {medicine.isGeneric && !medicine.isPmbjp && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                              Generic Brand
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-semibold text-emerald-700">
                          {medicine.compositionSummary}
                        </p>

                        <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">{medicine.manufacturer}</span>
                          <span>•</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                            {medicine.dosageForm}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                            {medicine.releaseProfile}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Price and substitute CTA */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 gap-2.5 shrink-0">
                      <div className="text-left sm:text-right">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 block">
                          {medicine.isPmbjp ? t('detailPage.janAushadhiPrice') : t('searchPage.brandMrp')}
                        </span>
                        <PriceCell paise={medicine.mrpPaise} size="lg" />
                      </div>

                      <Link
                        to={`/medicines/${medicine.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-sm shadow-sm transition-all min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                        aria-label={`View generic substitutes and prices for ${medicine.name}`}
                      >
                        <span>{t('searchPage.viewSubstitutes')}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Interactive 4-Pillar Platform Overview when query is empty */}
        {!queryParam && (
          <div className="space-y-8 -mt-12 relative z-20">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => setOcrModalOpen(true)}
                className="text-left p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-elevated hover:border-emerald-400 transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900 text-sm">1. Prescription &amp; Strip OCR</h3>
                  <ArrowRight className="w-4 h-4 text-emerald-600 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Scan blister packs or prescriptions with PII redaction and catalog confirmation.
                </p>
              </button>

              <Link
                to="/calculator"
                className="text-left p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-elevated hover:border-emerald-400 transition-all group block"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Calculator className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900 text-sm">2. Smart Basket Optimizer</h3>
                  <ArrowRight className="w-4 h-4 text-emerald-600 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Optimize monthly medicine baskets across 3 modes with up to 80% generic savings.
                </p>
              </Link>

              <Link
                to="/nearby"
                className="text-left p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-elevated hover:border-emerald-400 transition-all group block"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900 text-sm">3. Nearby Stock &amp; 3h Hold</h3>
                  <ArrowRight className="w-4 h-4 text-emerald-600 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  PostGIS map locator with Freshness Badges, Jan Aushadhi Kendras &amp; pickup hold codes.
                </p>
              </Link>

              <Link
                to="/schemes"
                className="text-left p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-elevated hover:border-emerald-400 transition-all group block"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900 text-sm">4. PMBJP &amp; PM-JAY Hub</h3>
                  <ArrowRight className="w-4 h-4 text-emerald-600 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Check Jan Aushadhi &amp; Ayushman Bharat benefits, documents, and official portals.
                </p>
              </Link>
            </div>

            {/* Clinical Trust Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">7-Attribute Equivalence</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">
                    Deterministic INN salt, strength, dosage form, and release matching with pharmacist review before Tier A.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
                  <TrendingDown className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">NPPA &amp; PMBJP Indexed</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">
                    Compare branded MRP directly against NPPA ceiling prices and certified Jan Aushadhi Kendra schedules.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Licensed Pharmacy Network</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">
                    Form 20/21 verified pharmacies with live inventory timestamps and missing-stock citizen demand alerts.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Mandatory User-Confirmed Strip OCR Modal */}
      <StripOcrModal isOpen={ocrModalOpen} onClose={() => setOcrModalOpen(false)} />

      {/* Missing Medicine Broadcast Modal */}
      <MissingMedicineModal
        isOpen={isMissingModalOpen}
        onClose={() => setIsMissingModalOpen(false)}
        initialMedicineName={queryParam}
      />
    </main>
  );
};
