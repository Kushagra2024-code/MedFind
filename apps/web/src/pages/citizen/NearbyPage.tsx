import React, { useState, Suspense, lazy } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Navigation,
  Phone,
  CheckCircle2,
  XCircle,
  Building,
} from 'lucide-react';
import { useNearby } from '../../hooks/useNearby';
import { Pharmacy } from '../../types';
import { FreshnessBadge } from '../../components/ui/FreshnessBadge';
import { PriceCell } from '../../components/ui/PriceCell';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

// Lazy-load Leaflet map component to keep initial bundle size ≤ 250 KB gzipped
const NearbyMap = lazy(() => import('../../components/map/NearbyMap'));

export const NearbyPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const medicineId = searchParams.get('medicineId') || undefined;

  const [pmbjpOnly, setPmbjpOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);

  const { data, isLoading, userLocation, geoError } = useNearby({
    medicineId,
    pmbjpOnly,
  });

  const allPharmacies = data?.pharmacies || [];

  const filteredPharmacies = allPharmacies.filter((p) => {
    if (pmbjpOnly && !p.isPmbjp) return false;
    if (inStockOnly && !p.inStock) return false;
    if (verifiedOnly && !p.isVerified) return false;
    return true;
  });

  const centerCoordinates: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [12.9716, 77.5946];

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            {t('nearbyPage.title')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t('nearbyPage.subtitle')}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPmbjpOnly(!pmbjpOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              pmbjpOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Building className="w-4 h-4" aria-hidden="true" />
            <span>{t('nearbyPage.filterPmbjpOnly')}</span>
          </button>

          <button
            type="button"
            onClick={() => setInStockOnly(!inStockOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              inStockOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{t('nearbyPage.filterInStockOnly')}</span>
          </button>

          <button
            type="button"
            onClick={() => setVerifiedOnly(!verifiedOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              verifiedOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span>{t('nearbyPage.filterVerifiedOnly')}</span>
          </button>
        </div>
      </div>

      {geoError && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs">
          Using default Bengaluru region coordinates (location permission not granted).
        </div>
      )}

      {/* Main Grid: List on Left, Map on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
        {/* Pharmacy List */}
        <section
          aria-label="Nearby Pharmacies List"
          className="lg:col-span-5 space-y-4 max-h-[700px] overflow-y-auto pr-1"
        >
          {isLoading ? (
            <div className="p-12 flex justify-center">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredPharmacies.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
              No pharmacies match the selected filters in this radius.
            </div>
          ) : (
            filteredPharmacies.map((pharmacy) => (
              <article
                key={pharmacy.id}
                onClick={() => setSelectedPharmacy(pharmacy)}
                className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer bg-white ${
                  selectedPharmacy?.id === pharmacy.id
                    ? 'border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-emerald-300 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">
                      {pharmacy.name}
                    </h3>
                    {pharmacy.isPmbjp && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        PMBJP Kendra
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 shrink-0">
                    {t('nearbyPage.distanceKm', { distance: pharmacy.distanceKm })}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                  {pharmacy.address}
                </p>

                {/* Status badges */}
                <div className="flex items-center gap-2 flex-wrap mb-3">
                  <FreshnessBadge freshness={pharmacy.freshness} />

                  {pharmacy.inStock ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('nearbyPage.inStock')}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('nearbyPage.outOfStock')}</span>
                    </span>
                  )}

                  {pharmacy.pricePaise && (
                    <span className="text-xs font-semibold text-slate-700 ml-auto">
                      <PriceCell paise={pharmacy.pricePaise} size="md" />
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.lat},${pharmacy.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs min-h-[44px] flex-1 transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('nearbyPage.getDirections')}</span>
                  </a>

                  {pharmacy.phone && (
                    <a
                      href={`tel:${pharmacy.phone}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs min-h-[44px] transition-colors"
                      aria-label={`${t('nearbyPage.callPharmacy')} ${pharmacy.name}`}
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Call</span>
                    </a>
                  )}
                </div>
              </article>
            ))
          )}
        </section>

        {/* Map on Right */}
        <section
          aria-label="Interactive Map"
          className="lg:col-span-7 h-[450px] lg:h-auto min-h-[450px] sticky top-20"
        >
          <Suspense
            fallback={
              <div className="w-full h-full min-h-[400px] rounded-2xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center">
                <LoadingSpinner size="lg" />
                <p className="text-xs text-slate-500 mt-2">Loading OpenStreetMap tiles...</p>
              </div>
            }
          >
            <NearbyMap
              center={centerCoordinates}
              pharmacies={filteredPharmacies}
              selectedPharmacy={selectedPharmacy}
              onSelectPharmacy={(p) => setSelectedPharmacy(p)}
            />
          </Suspense>
        </section>
      </div>
    </main>
  );
};
