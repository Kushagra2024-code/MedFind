import React, { useState, Suspense, lazy } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Navigation,
  Phone,
  CheckCircle2,
  XCircle,
  Building,
  Clock,
  Radio,
} from 'lucide-react';
import { useNearby } from '../../hooks/useNearby';
import { Pharmacy } from '../../types';
import { FreshnessBadge } from '../../components/ui/FreshnessBadge';
import { PriceCell } from '../../components/ui/PriceCell';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ReservationModal } from '../../components/reservation/ReservationModal';
import { MissingMedicineModal } from '../../components/citizen/MissingMedicineModal';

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
  const [selectedPharmacyForHold, setSelectedPharmacyForHold] = useState<Pharmacy | null>(null);
  const [isMissingModalOpen, setIsMissingModalOpen] = useState(false);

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
    : [26.8467, 80.9462];

  const pmbjpCount = filteredPharmacies.filter((p) => p.isPmbjp).length;

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-medical-hero rounded-3xl p-6 sm:p-8 text-white shadow-elevated space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-semibold mb-2.5">
              <Navigation className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>PostGIS Spatial Locator • Live Freshness Badges</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {t('nearbyPage.title')}
            </h1>
            <p className="text-sm text-emerald-100/90 mt-1">
              {t('nearbyPage.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm text-center">
              <span className="block text-lg font-extrabold text-white leading-none">{filteredPharmacies.length}</span>
              <span className="text-[11px] text-emerald-100 font-medium">Stores Found</span>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm text-center">
              <span className="block text-lg font-extrabold text-emerald-300 leading-none">{pmbjpCount}</span>
              <span className="text-[11px] text-emerald-100 font-medium">PMBJP Kendras</span>
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/15">
          <button
            type="button"
            onClick={() => setPmbjpOnly(!pmbjpOnly)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border min-h-[40px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
              pmbjpOnly
                ? 'bg-white text-emerald-950 border-white shadow-sm'
                : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
            }`}
          >
            <Building className="w-4 h-4" aria-hidden="true" />
            <span>{t('nearbyPage.filterPmbjpOnly')}</span>
          </button>

          <button
            type="button"
            onClick={() => setInStockOnly(!inStockOnly)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border min-h-[40px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
              inStockOnly
                ? 'bg-white text-emerald-950 border-white shadow-sm'
                : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{t('nearbyPage.filterInStockOnly')}</span>
          </button>

          <button
            type="button"
            onClick={() => setVerifiedOnly(!verifiedOnly)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border min-h-[40px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
              verifiedOnly
                ? 'bg-white text-emerald-950 border-white shadow-sm'
                : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
            }`}
          >
            <span>{t('nearbyPage.filterVerifiedOnly')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMissingModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 min-h-[40px] transition-colors sm:ml-auto shadow-sm"
            title="Broadcast missing medicine demand alert to local pharmacies"
          >
            <Radio className="w-3.5 h-3.5 text-slate-900 animate-pulse" />
            <span>Missing Stock? Broadcast Alert</span>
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
            <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-600 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-slate-900">No pharmacies found with current filters</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Looking for a medicine that isn't in stock nearby? Broadcast an anonymous request to alert licensed local pharmacies.
              </p>
              <button
                type="button"
                onClick={() => setIsMissingModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-colors"
              >
                <Radio className="w-4 h-4" />
                <span>Broadcast Missing Medicine Request</span>
              </button>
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

                  {pharmacy.inStock && (
                    <button
                      type="button"
                      onClick={() => setSelectedPharmacyForHold(pharmacy)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold text-xs min-h-[44px] transition-colors"
                    >
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Hold 3h</span>
                    </button>
                  )}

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

      {/* 3-Hour Medicine Hold Reservation Modal */}
      <ReservationModal
        isOpen={!!selectedPharmacyForHold}
        onClose={() => setSelectedPharmacyForHold(null)}
        pharmacyId={selectedPharmacyForHold?.id}
        medicineId={medicineId}
        medicineName="Prescribed Medicine"
        pharmacyName={selectedPharmacyForHold?.name || ''}
        pricePaise={selectedPharmacyForHold?.pricePaise || 2000}
      />

      {/* Missing Medicine Broadcast Modal */}
      <MissingMedicineModal
        isOpen={isMissingModalOpen}
        onClose={() => setIsMissingModalOpen(false)}
        initialCoords={userLocation || undefined}
      />
    </main>
  );
};
