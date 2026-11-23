import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ExternalLink, CheckCircle2, FileText, Building2, ShieldCheck, ArrowRight, Info } from 'lucide-react';
import { apiClient } from '../../lib/api';
import { Scheme } from '../../types';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export const SchemesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language === 'hi' ? 'hi' : 'en') as 'en' | 'hi';

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchemeCode, setSelectedSchemeCode] = useState<string>('PMBJP');
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  useEffect(() => {
    async function loadSchemes() {
      try {
        setLoading(true);
        const data = await apiClient.get<{ schemes: Scheme[] }>('/schemes');
        if (data && data.schemes) {
          setSchemes(data.schemes);
        }
      } catch (err) {
        console.error('Failed to load schemes:', err);
      } finally {
        setLoading(false);
      }
    }
    loadSchemes();
  }, []);

  const activeScheme = schemes.find((s) => s.code === selectedSchemeCode) || schemes[0];

  const handleToggleCheck = (itemId: number) => {
    setCheckedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  return (
    <main id="main-content" className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
      {/* Page Title & Mission Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 rounded-3xl p-6 sm:p-10 text-white shadow-md mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-700/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold uppercase tracking-wider mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          {t('schemes.verifiedBadge', 'Official Government Welfare Hub')}
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3">
          {currentLang === 'hi'
            ? 'सार्वजनिक स्वास्थ्य एवं सस्ती दवा योजनाएं'
            : 'Government Schemes & Affordable Medicine Hub'}
        </h1>
        <p className="text-emerald-100 max-w-2xl text-sm sm:text-base leading-relaxed">
          {currentLang === 'hi'
            ? 'भारत सरकार और राज्य सरकारों द्वारा नागरिकों को गुणवत्तापूर्ण जेनेरिक दवाएं और कैशलेस अस्पताल उपचार प्रदान करने वाली आधिकारिक योजनाएं।'
            : 'Verified national and state healthcare programs ensuring high-quality generic medicines and cashless hospital treatment for every citizen.'}
        </p>
      </div>

      {loading ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Navigation Tabs (Left Sidebar on desktop) */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
              {t('schemes.selectScheme', 'Select Scheme')}
            </h2>
            {schemes.map((scheme) => {
              const isSelected = scheme.code === selectedSchemeCode;
              return (
                <button
                  key={scheme.id}
                  onClick={() => {
                    setSelectedSchemeCode(scheme.code);
                    setCheckedItems({});
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all text-sm font-medium ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-500 shadow-sm text-emerald-950 font-semibold ring-2 ring-emerald-500/20'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                      {scheme.code}
                    </span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      {scheme.level === 'CENTRAL' ? 'National (GOI)' : scheme.state || 'State'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold line-clamp-1">
                    {scheme.title[currentLang] || scheme.title.en}
                  </div>
                </button>
              );
            })}

            {/* Quick Links Card */}
            <div className="bg-slate-100 border border-slate-200 rounded-2xl p-5 mt-6">
              <h3 className="font-bold text-sm text-slate-800 mb-2 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-700" />
                {t('schemes.findKendra', 'Looking for Jan Aushadhi?')}
              </h3>
              <p className="text-xs text-slate-600 mb-4">
                Locate verified PMBJP Kendras in your neighborhood with stock and directions on our live map.
              </p>
              <Link
                to="/nearby"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
              >
                Open Kendra Map <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Scheme Details (Right Column) */}
          {activeScheme && (
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-900 text-xs font-bold uppercase tracking-wider">
                        {activeScheme.code}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {activeScheme.level === 'CENTRAL' ? 'Central Scheme' : `State: ${activeScheme.state}`}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                      {activeScheme.title[currentLang] || activeScheme.title.en}
                    </h2>
                  </div>

                  <a
                    href={activeScheme.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors shadow-sm min-h-[44px]"
                  >
                    Visit Official Portal
                    <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
                  </a>
                </div>

                {/* Summary & Benefits */}
                <div className="py-6 space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      {t('schemes.about', 'About the Initiative')}
                    </h3>
                    <p className="text-slate-700 text-sm sm:text-base leading-relaxed">
                      {activeScheme.summary[currentLang] || activeScheme.summary.en}
                    </p>
                  </div>

                  <div className="bg-emerald-50/60 border border-emerald-100 rounded-2xl p-4">
                    <h3 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-1">
                      {t('schemes.keyBenefits', 'Citizen Benefits')}
                    </h3>
                    <p className="text-emerald-950 text-sm leading-relaxed">
                      {activeScheme.benefits[currentLang] || activeScheme.benefits.en}
                    </p>
                  </div>
                </div>

                {/* Steps to Avail */}
                <div className="py-4 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {t('schemes.howToAvail', 'How to Avail (Step-by-Step)')}
                  </h3>
                  <div className="bg-slate-50 rounded-2xl p-4 text-slate-700 text-sm whitespace-pre-line leading-relaxed">
                    {activeScheme.steps[currentLang] || activeScheme.steps.en}
                  </div>
                </div>

                {/* Interactive Eligibility Checklist */}
                <div className="py-6 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      {t('schemes.checklist', 'Interactive Eligibility Checklist')}
                    </h3>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Informational self-check only
                    </span>
                  </div>

                  <div className="space-y-2 mb-3">
                    {activeScheme.eligibilityItems.map((item) => {
                      const isChecked = !!checkedItems[item.id];
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                              : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleCheck(item.id)}
                            className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                          />
                          <span className="text-sm font-medium leading-snug">
                            {item.text[currentLang] || item.text.en}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs">
                    <Info className="w-4 h-4 flex-shrink-0 text-amber-700 mt-0.5" />
                    <p>
                      <strong>Zero Ambiguity Rule:</strong> MediFind does not make binding clinical or scheme determinations. Final eligibility is established strictly by government authorities and empaneled centers.
                    </p>
                  </div>
                </div>

                {/* Required Documents */}
                <div className="py-4 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-slate-600" />
                    {t('schemes.documents', 'Required Documents')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeScheme.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium"
                      >
                        <span className="text-slate-800">{doc.name[currentLang] || doc.name.en}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            doc.mandatory
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {doc.mandatory ? 'Mandatory' : 'Optional'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
};
