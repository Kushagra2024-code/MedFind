import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  MapPin,
  TrendingDown,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { useMedicineDetail, useMedicineSubstitutes } from '../../hooks/useSearch';
import { TierBadge } from '../../components/ui/TierBadge';
import { PriceCell } from '../../components/ui/PriceCell';
import { ClinicalNotice } from '../../components/ui/ClinicalNotice';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ReservationModal } from '../../components/reservation/ReservationModal';

export const MedicineDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();

  const { data: medicine, isLoading: medLoading, isError: medError } = useMedicineDetail(id);
  const { data: subsData, isLoading: subsLoading } = useMedicineSubstitutes(id);

  const [reserveTarget, setReserveTarget] = useState<{
    pharmacyId?: string;
    medicineId?: string;
    medicineName: string;
    pharmacyName?: string;
    pricePaise: number;
  } | null>(null);

  if (medLoading) {
    return (
      <main id="main-content" className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-slate-500 mt-2">Loading medicine clinical profile...</p>
      </main>
    );
  }

  if (medError || !medicine) {
    return (
      <main id="main-content" className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="p-6 bg-white rounded-2xl border border-red-200">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" aria-hidden="true" />
          <h1 className="text-xl font-bold text-slate-900 mb-2">Medicine Not Found</h1>
          <p className="text-sm text-slate-600 mb-6">Could not locate medicine records for the requested identifier.</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Return to Search</span>
          </Link>
        </div>
      </main>
    );
  }

  const substitutes = subsData?.substitutes || [];

  return (
    <main id="main-content" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Back button */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700 min-h-[44px] min-w-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('common.back')}</span>
        </Link>
      </div>

      {/* Main Medicine Card */}
      <section className="bg-white rounded-3xl border border-slate-200/90 shadow-card p-6 sm:p-8 space-y-6 border-t-4 border-t-emerald-600">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                {medicine.name}
              </h1>
              {medicine.isPmbjp ? (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Jan Aushadhi Generic
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Branded Medicine
                </span>
              )}
            </div>

            <p className="text-base font-semibold text-emerald-800">
              {medicine.compositionSummary}
            </p>

            <p className="text-sm text-slate-500">
              Manufactured by <strong className="text-slate-700">{medicine.manufacturer}</strong>
            </p>
          </div>

          {/* Pricing & CTA */}
          <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-4 sm:pt-0 border-slate-100 gap-3">
            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-500 font-medium block">
                {t('searchPage.brandMrp')}
              </span>
              <PriceCell paise={medicine.mrpPaise} size="xl" />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setReserveTarget({
                    medicineName: medicine.name,
                    pricePaise: medicine.mrpPaise,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold text-sm transition-colors min-h-[44px]"
              >
                <Clock className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Hold 3h</span>
              </button>
              <Link
                to={`/nearby?medicineId=${medicine.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-colors min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>{t('detailPage.findNearby')}</span>
              </Link>
              <Link
                to={`/compare?medicineId=${medicine.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm transition-colors min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <span>{t('detailPage.comparePrices')}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 7-Parameter Attribute Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm">
          <div>
            <span className="text-slate-500 block font-medium">{t('detailPage.dosageForm')}</span>
            <span className="font-semibold text-slate-800">{medicine.dosageForm}</span>
          </div>
          <div>
            <span className="text-slate-500 block font-medium">{t('detailPage.strength')}</span>
            <span className="font-semibold text-slate-800">{medicine.strength}</span>
          </div>
          <div>
            <span className="text-slate-500 block font-medium">{t('detailPage.releaseProfile')}</span>
            <span className="font-semibold text-slate-800">{medicine.releaseProfile}</span>
          </div>
          <div>
            <span className="text-slate-500 block font-medium">{t('detailPage.route')}</span>
            <span className="font-semibold text-slate-800">{medicine.route}</span>
          </div>
        </div>
      </section>

      {/* Mandatory Persistent Clinical Advisory Notice */}
      <ClinicalNotice />

      {/* Verified Substitutes Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {t('detailPage.substitutesHeading')}
            </h2>
            <p className="text-sm text-slate-500">
              Only pharmacist-reviewed Tier A and clinically similar Tier B substitutes are listed.
            </p>
          </div>
        </div>

        {subsLoading ? (
          <div className="py-8 flex justify-center">
            <LoadingSpinner size="md" />
          </div>
        ) : substitutes.length === 0 ? (
          <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
            {t('detailPage.noSubstitutes')}
          </div>
        ) : (
          <div className="space-y-4">
            {substitutes.map((alt) => (
              <article
                key={alt.medicine.id}
                className="p-5 sm:p-6 bg-white rounded-2xl border-2 border-slate-200 hover:border-emerald-400 shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-slate-900">
                      {alt.medicine.name}
                    </h3>

                    {/* ONLY BADGE COMPONENT FOR TIERS */}
                    <TierBadge
                      tier={alt.tier}
                      showDescription={true}
                      validatorName={alt.validatorName}
                    />

                    {alt.isPmbjp && (
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Jan Aushadhi
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500">
                    Maker: {alt.medicine.manufacturer} • {alt.medicine.dosageForm} • {alt.medicine.strength}
                  </p>

                  {/* Savings callout */}
                  {alt.savingsPercentage > 0 && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                      <TrendingDown className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Save {alt.savingsPercentage}% vs {medicine.name}</span>
                    </div>
                  )}
                </div>

                {/* Price and Actions */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 gap-3 shrink-0">
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-slate-500 block">Generic Price</span>
                    <PriceCell paise={alt.pricePaise} size="lg" />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setReserveTarget({
                          medicineId: alt.medicine.id,
                          medicineName: alt.medicine.name,
                          pricePaise: alt.pricePaise,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold text-xs transition-colors min-h-[44px]"
                    >
                      <Clock className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Hold 3h</span>
                    </button>
                    <Link
                      to={`/nearby?medicineId=${alt.medicine.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-colors min-h-[44px] min-w-[44px]"
                      aria-label={`Find nearby stock for ${alt.medicine.name}`}
                    >
                      <MapPin className="w-4 h-4" aria-hidden="true" />
                      <span>Find Stock</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3-Hour Medicine Hold Modal */}
      <ReservationModal
        isOpen={!!reserveTarget}
        onClose={() => setReserveTarget(null)}
        pharmacyId={reserveTarget?.pharmacyId}
        medicineId={reserveTarget?.medicineId}
        medicineName={reserveTarget?.medicineName || ''}
        pharmacyName={reserveTarget?.pharmacyName || 'Nearest In-Stock Partner Pharmacy'}
        pricePaise={reserveTarget?.pricePaise || 2000}
      />
    </main>
  );
};
