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
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-emerald-50/80 via-white to-transparent pt-12 pb-8 sm:pt-16 sm:pb-12 border-b border-emerald-100/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold uppercase tracking-wider mb-4 border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            <span>Govt. PMBJP &amp; NPPA Aligned</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-4">
            {t('searchPage.heroTitle')}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-8 leading-relaxed">
            {t('searchPage.heroSubtitle')}
          </p>

          {/* Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search Medicine Database"
            className="relative max-w-2xl mx-auto"
          >
            <div className="flex items-center rounded-2xl bg-white shadow-xl shadow-emerald-900/5 border-2 border-emerald-500/80 focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-500/20 transition-all p-1.5 sm:p-2">
              <div className="pl-3 pr-2 text-emerald-600">
                <Search className="w-6 h-6" aria-hidden="true" />
              </div>

              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder={t('common.searchPlaceholder')}
                aria-label={t('common.searchPlaceholder')}
                className="w-full bg-transparent px-2 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none text-base sm:text-lg font-medium"
              />

              {/* Camera OCR Scan Button */}
              <button
                type="button"
                onClick={() => setOcrModalOpen(true)}
                aria-label="Scan Medicine Strip Photo"
                title="Scan Medicine Strip (OCR)"
                className="p-2.5 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <Camera className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Voice Search Button */}
              <button
                type="button"
                onClick={startVoiceSearch}
                aria-label="Voice Search"
                className={`p-2.5 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center ${
                  isListening ? 'animate-pulse text-red-600 bg-red-50' : ''
                }`}
              >
                <Mic className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Search Submit Button */}
              <button
                type="submit"
                className="ml-1 sm:ml-2 inline-flex items-center justify-center px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base shadow transition-all min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                <span>{t('common.search')}</span>
              </button>
            </div>
          </form>

          {/* Popular searches pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm">
            <span className="text-slate-500 font-medium">{t('searchPage.popularSearches')}</span>
            {POPULAR_SEARCHES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handlePopularClick(item)}
                className="px-3 py-1.5 rounded-full bg-white text-slate-700 border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 transition-all font-medium min-h-[44px] sm:min-h-0 flex items-center"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-8" aria-live="polite">
        {isLoading && (
          <div className="py-12 flex flex-col items-center justify-center">
            <LoadingSpinner size="lg" />
            <p className="text-sm text-slate-500 mt-2">Searching medicine catalog and equivalence graphs...</p>
          </div>
        )}

        {isError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-3">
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
              <h2 className="text-base sm:text-lg font-bold text-slate-800">
                {t('searchPage.resultsFound', { count: data.medicines.length, query: queryParam })}
              </h2>
            </div>

            {data.medicines.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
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
                    className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-300 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                          {medicine.name}
                        </h3>
                        {medicine.isPmbjp && (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Jan Aushadhi PMBJP
                          </span>
                        )}
                        {medicine.isGeneric && !medicine.isPmbjp && (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-300">
                            Generic Brand
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-medium text-emerald-700">
                        {medicine.compositionSummary}
                      </p>

                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span>{medicine.manufacturer}</span>
                        <span>•</span>
                        <span>{medicine.dosageForm}</span>
                        <span>•</span>
                        <span>{medicine.releaseProfile}</span>
                      </div>
                    </div>

                    {/* Price and substitute CTA */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 gap-2 shrink-0">
                      <div className="text-left sm:text-right">
                        <span className="text-xs text-slate-500 block">
                          {medicine.isPmbjp ? t('detailPage.janAushadhiPrice') : t('searchPage.brandMrp')}
                        </span>
                        <PriceCell paise={medicine.mrpPaise} size="lg" />
                      </div>

                      <Link
                        to={`/medicines/${medicine.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-colors min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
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

        {/* Informative Value Props when query is empty */}
        {!queryParam && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Bioequivalent Verification</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Deterministic matching checks all 7 clinical attributes plus human pharmacist sign-off before marking Tier A.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <TrendingDown className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Up to 80% Cost Savings</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Compare brand prices with certified Jan Aushadhi Kendra rates indexed directly from official government schedules.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Building2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Real Pharmacy Availability</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Find exactly which nearby pharmacy or Kendra has the medicine in stock right now, with verified freshness tags.
              </p>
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
