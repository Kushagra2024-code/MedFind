import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Trash2,
  Calculator,
  TrendingDown,
  ShieldCheck,
  Printer,
  Search,
  Sparkles,
  MapPin,
  Clock,
  Radio,
  Building2,
  AlertTriangle,
  LocateFixed,
} from 'lucide-react';
import type { BasketOptimizeMode } from '../../types';
import { useSearch } from '../../hooks/useSearch';
import { BasketLineDraft, useBasketOptimizer } from '../../hooks/useBasketOptimizer';
import { PriceCell } from '../../components/ui/PriceCell';
import { ClinicalNotice } from '../../components/ui/ClinicalNotice';
import { TierBadge } from '../../components/ui/TierBadge';
import { FreshnessBadge } from '../../components/ui/FreshnessBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ReservationModal } from '../../components/reservation/ReservationModal';
import { MissingMedicineModal } from '../../components/citizen/MissingMedicineModal';

interface PrefillBasketItem {
  medicineId: string;
  brandName: string;
  genericLabel: string;
  mrpPaise: number;
  packSize: number;
  monthlyUnits?: number;
}

const QUICK_PRESETS: Array<Omit<BasketLineDraft, 'dosePerDay' | 'daysPerMonth' | 'monthlyUnits'>> = [
  {
    medicineId: '00000000-0000-0000-0000-000000000001',
    brandName: 'Dolo 650',
    genericLabel: 'Paracetamol 650mg Tablet',
    mrpPaise: 3450,
    packSize: 15,
  },
  {
    medicineId: '00000000-0000-0000-0000-000000000004',
    brandName: 'Glycomet 500',
    genericLabel: 'Metformin Hydrochloride 500mg Tablet',
    mrpPaise: 2400,
    packSize: 10,
  },
  {
    medicineId: '00000000-0000-0000-0000-000000000002',
    brandName: 'Calpol 650',
    genericLabel: 'Paracetamol 650mg Tablet',
    mrpPaise: 3380,
    packSize: 15,
  },
  {
    medicineId: '00000000-0000-0000-0000-000000000003',
    brandName: 'Paracetamol 650 PMBJP',
    genericLabel: 'Paracetamol 650mg (Jan Aushadhi)',
    mrpPaise: 800,
    packSize: 10,
  },
];

const STRATEGY_OPTIONS: Array<{ value: BasketOptimizeMode; label: string; hint: string }> = [
  {
    value: 'BALANCED',
    label: 'Balanced (Cost + Stops)',
    hint: 'Minimizes total cost while avoiding extra pharmacy trips',
  },
  {
    value: 'MIN_COST',
    label: 'Lowest Total Cost',
    hint: 'Finds absolute lowest ₹ cost across nearby verified stores',
  },
  {
    value: 'SINGLE_PHARMACY',
    label: 'Single Pharmacy (1 Stop)',
    hint: 'Best single store maximizing basket coverage at lowest cost',
  },
];

function mergePrefillIntoBasket(
  base: BasketLineDraft[],
  prefill?: PrefillBasketItem[]
): BasketLineDraft[] {
  if (!prefill || prefill.length === 0) return base;
  const merged: BasketLineDraft[] = [];
  const seen = new Set<string>();
  for (const item of prefill) {
    if (!item.medicineId || seen.has(item.medicineId)) continue;
    seen.add(item.medicineId);
    const units = Math.max(1, item.monthlyUnits ?? 30);
    merged.push({
      medicineId: item.medicineId,
      brandName: item.brandName,
      genericLabel: item.genericLabel,
      mrpPaise: item.mrpPaise,
      packSize: item.packSize > 0 ? item.packSize : 10,
      dosePerDay: 1,
      daysPerMonth: units,
      monthlyUnits: units,
    });
  }
  for (const existing of base) {
    if (!seen.has(existing.medicineId)) {
      seen.add(existing.medicineId);
      merged.push(existing);
    }
  }
  return merged;
}

export const AffordabilityCalculatorPage: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const prefillItems = (location.state as { prefillItems?: PrefillBasketItem[] } | null)?.prefillItems;
  const lastPrefillRef = useRef<PrefillBasketItem[] | undefined>(prefillItems);

  // Default chronic care basket using real seeded catalog IDs, merged with any prefilled items
  const [basket, setBasket] = useState<BasketLineDraft[]>(() =>
    mergePrefillIntoBasket(
      [
        {
          ...QUICK_PRESETS[0],
          dosePerDay: 2,
          daysPerMonth: 30,
          monthlyUnits: 60,
        },
        {
          ...QUICK_PRESETS[1],
          dosePerDay: 2,
          daysPerMonth: 30,
          monthlyUnits: 60,
        },
      ],
      prefillItems
    )
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [dosePerDay, setDosePerDay] = useState<number>(1);
  const [daysCount, setDaysCount] = useState<number>(30);
  const [mode, setMode] = useState<BasketOptimizeMode>('BALANCED');
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [allowTierB, setAllowTierB] = useState<boolean>(true);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 26.8467,
    lng: 80.9462,
  });

  const [reserveTarget, setReserveTarget] = useState<{
    pharmacyId?: string;
    medicineId?: string;
    medicineName: string;
    pharmacyName: string;
    pricePaise: number;
  } | null>(null);
  const [missingMedicineName, setMissingMedicineName] = useState<string | null>(null);

  const { data: searchData, isFetching: isSearching } = useSearch(searchQuery);
  const optimizer = useBasketOptimizer();

  const runOptimization = (
    nextBasket: BasketLineDraft[] = basket,
    nextMode: BasketOptimizeMode = mode,
    nextRadiusKm: number = radiusKm,
    nextAllowTierB: boolean = allowTierB,
    nextCoords = coords
  ) => {
    if (nextBasket.length === 0) return;
    optimizer.mutate({
      items: nextBasket,
      lat: nextCoords.lat,
      lng: nextCoords.lng,
      radiusMeters: nextRadiusKm * 1000,
      mode: nextMode,
      allowTierB: nextAllowTierB,
    });
  };

  useEffect(() => {
    runOptimization(basket);
  }, []);

  useEffect(() => {
    if (prefillItems && prefillItems.length > 0 && prefillItems !== lastPrefillRef.current) {
      lastPrefillRef.current = prefillItems;
      const updated = mergePrefillIntoBasket(basket, prefillItems);
      setBasket(updated);
      runOptimization(updated);
    }
  }, [prefillItems]);

  const addDraftToBasket = (
    med: Omit<BasketLineDraft, 'dosePerDay' | 'daysPerMonth' | 'monthlyUnits'>
  ) => {
    if (basket.some((b) => b.medicineId === med.medicineId)) {
      return;
    }
    const monthlyUnits = Math.max(1, dosePerDay * daysCount);
    const updated = [
      ...basket,
      {
        ...med,
        dosePerDay,
        daysPerMonth: daysCount,
        monthlyUnits,
      },
    ];
    setBasket(updated);
    setSearchQuery('');
    runOptimization(updated);
  };

  const handleRemove = (medicineId: string) => {
    const updated = basket.filter((b) => b.medicineId !== medicineId);
    setBasket(updated);
    if (updated.length > 0) {
      runOptimization(updated);
    }
  };

  const handleUseGps = () => {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(next);
        runOptimization(basket, mode, radiusKm, allowTierB, next);
      });
    }
  };

  const result = basket.length > 0 ? optimizer.data : undefined;

  return (
    <main id="main-content" className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
      {/* Top Banner */}
      <div className="bg-medical-hero rounded-3xl p-6 sm:p-10 text-white shadow-elevated mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
          {t('calculator.badge', 'Smart Medicine Basket Optimizer')}
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3">
          Smart Medicine Basket Optimizer
        </h1>
        <p className="text-emerald-100/90 max-w-3xl text-sm sm:text-base leading-relaxed">
          Optimize your full monthly prescription across clinically eligible alternatives, real-time PostGIS pharmacy stock, and official PMBJP / NPPA pricing — balancing lowest ₹ total cost with minimal store stops.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Basket Builder & Optimization Results */}
        <div className="lg:col-span-8 space-y-6">
          {/* Add Medicine Card */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-card space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Add Medicines to Prescription Basket
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 relative">
                <label
                  htmlFor="basket-search-input"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Search Medicine Catalog
                </label>
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-3.5"
                    aria-hidden="true"
                  />
                  <input
                    id="basket-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type brand or salt (e.g., Dolo, Metformin)..."
                    className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Live Search Dropdown */}
                {searchQuery.trim().length > 1 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                    {isSearching ? (
                      <div className="p-3 text-xs text-slate-500">Searching catalog...</div>
                    ) : searchData?.medicines && searchData.medicines.length > 0 ? (
                      searchData.medicines.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            addDraftToBasket({
                              medicineId: m.id,
                              brandName: m.brandName || m.name,
                              genericLabel: m.compositionSummary || m.genericName,
                              mrpPaise: m.mrpPaise || 3000,
                              packSize: 10,
                            })
                          }
                          className="w-full text-left px-3 py-2.5 hover:bg-emerald-50 border-b border-slate-100 last:border-b-0 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {m.brandName || m.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {m.compositionSummary || m.genericName}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-emerald-700 shrink-0">
                            <PriceCell paise={m.mrpPaise || 0} size="sm" />
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="p-3 text-xs text-slate-500">
                        No catalog matches for "{searchQuery}".
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="dose-select"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Dose / Day
                </label>
                <input
                  id="dose-select"
                  type="number"
                  min="1"
                  max="10"
                  value={dosePerDay}
                  onChange={(e) => setDosePerDay(parseInt(e.target.value, 10) || 1)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="days-select"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Days / Month
                </label>
                <input
                  id="days-select"
                  type="number"
                  min="1"
                  max="31"
                  value={daysCount}
                  onChange={(e) => setDaysCount(parseInt(e.target.value, 10) || 30)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Quick-add Presets */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-semibold text-slate-500">Quick Add:</span>
              {QUICK_PRESETS.map((preset) => {
                const added = basket.some((b) => b.medicineId === preset.medicineId);
                return (
                  <button
                    key={preset.medicineId}
                    type="button"
                    disabled={added}
                    onClick={() => addDraftToBasket(preset)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      added
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 opacity-60 cursor-default'
                        : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    {added ? `✓ ${preset.brandName}` : `+ ${preset.brandName}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Current Basket Table */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Your Monthly Basket ({basket.length}{' '}
                {basket.length === 1 ? 'medicine' : 'medicines'})
              </h2>
              {basket.length > 0 && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 px-3 py-1.5 rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Plan
                </button>
              )}
            </div>

            {basket.length === 0 ? (
              <div className="py-10 text-center text-slate-500 text-sm">
                Your basket is empty. Search or quick-add medicines above to run optimization.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {basket.map((item) => (
                  <div
                    key={item.medicineId}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900 text-sm">{item.brandName}</div>
                      <div className="text-xs text-slate-500">{item.genericLabel}</div>
                      <div className="text-xs font-medium text-emerald-800 bg-emerald-50 inline-block px-2 py-0.5 rounded">
                        MRP: <PriceCell paise={item.mrpPaise} /> / pack ({item.packSize} units)
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="text-right">
                        <div className="text-xs font-semibold text-slate-700">
                          {item.dosePerDay} / day × {item.daysPerMonth} days
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {item.monthlyUnits} units / month
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(item.medicineId)}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50"
                        title="Remove from basket"
                        aria-label={`Remove ${item.brandName} from basket`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optimization Preferences */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-600" />
                Optimization Constraints &amp; Strategy
              </h2>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Search radius"
                  value={radiusKm}
                  onChange={(e) => {
                    const nextR = Number(e.target.value);
                    setRadiusKm(nextR);
                    runOptimization(basket, mode, nextR, allowTierB, coords);
                  }}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                >
                  <option value={3}>Within 3 km</option>
                  <option value={5}>Within 5 km</option>
                  <option value={10}>Within 10 km</option>
                  <option value={25}>Within 25 km</option>
                </select>
                <button
                  type="button"
                  onClick={handleUseGps}
                  className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  <LocateFixed className="w-3.5 h-3.5 text-emerald-600" />
                  <span>GPS</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {STRATEGY_OPTIONS.map((opt) => {
                const active = mode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setMode(opt.value);
                      runOptimization(basket, opt.value, radiusKm, allowTierB, coords);
                    }}
                    className={`text-left p-3.5 rounded-2xl border transition-all ${
                      active
                        ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{opt.hint}</div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowTierB}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAllowTierB(checked);
                    runOptimization(basket, mode, radiusKm, checked, coords);
                  }}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  Include Tier B clinically similar substitutes (requires pharmacist confirmation; Tier C strictly excluded)
                </span>
              </label>

              <button
                type="button"
                disabled={basket.length === 0 || optimizer.isPending}
                onClick={() => runOptimization()}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm disabled:opacity-50 min-h-[44px] shrink-0"
              >
                {optimizer.isPending ? 'Optimizing...' : 'Optimize Basket'}
              </button>
            </div>
          </div>

          {/* Live Pharmacy Shopping Plan */}
          {optimizer.isPending ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center">
              <LoadingSpinner size="lg" />
              <p className="text-sm text-slate-500 mt-3">
                Computing clinical equivalence &amp; PostGIS inventory optimization...
              </p>
            </div>
          ) : (
            result && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">
                    Optimized Pharmacy Fulfillment Plan ({result.summary.stopsCount}{' '}
                    {result.summary.stopsCount === 1 ? 'stop' : 'stops'})
                  </h2>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    {result.summary.coveredItemsCount}/{result.summary.totalItemsCount} stocked nearby
                  </span>
                </div>

                {result.pharmacyStops.map((stop, idx) => (
                  <article
                    key={stop.pharmacyId}
                    className="bg-white border-2 border-emerald-200 rounded-3xl p-6 shadow-sm space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold">
                            Stop {idx + 1}
                          </span>
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                            {stop.pharmacyName}
                          </h3>
                          {stop.kind === 'JAN_AUSHADHI_KENDRA' && (
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Jan Aushadhi Kendra
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <Building2 className="w-3.5 h-3.5" /> Verified
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>
                            {(stop.distanceMeters / 1000).toFixed(2)} km away •{' '}
                            {stop.addressLine || 'Verified Address'}
                            {stop.pincode ? ` (${stop.pincode})` : ''}
                          </span>
                        </p>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <span className="text-xs text-slate-500 block">Stop Subtotal</span>
                        <PriceCell paise={stop.subtotalPaise} size="lg" />
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {stop.items.map((line) => (
                        <div
                          key={`${stop.pharmacyId}-${line.prescribedMedicineId}`}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs text-slate-500 line-through">
                                {line.prescribedBrandName}
                              </span>
                              <span className="text-xs font-bold text-slate-400">→</span>
                              <span className="text-sm font-bold text-slate-900">
                                {line.recommendedBrandName}
                              </span>

                              {line.equivalenceTier === 'EXACT' ? (
                                <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  Exact Prescribed Brand
                                </span>
                              ) : (
                                <TierBadge tier={line.equivalenceTier} showDescription={false} />
                              )}

                              {line.freshnessBand && (
                                <FreshnessBadge freshness={line.freshnessBand} />
                              )}
                            </div>

                            <div className="text-xs text-slate-600">
                              {line.recommendedGenericLabel} • {line.recommendedPacksRequired}{' '}
                              {line.recommendedPacksRequired === 1 ? 'pack' : 'packs'} (
                              {line.recommendedPackSize} units/pack) ×{' '}
                              <PriceCell paise={line.unitPackPricePaise} size="sm" />
                            </div>

                            {line.requiresPharmacistConfirmation && (
                              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                <span>Pharmacist confirmation recommended before switching</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                            <div className="text-right">
                              <PriceCell paise={line.optimizedMonthlyPaise} size="md" />
                              {line.monthlySavingsPaise > 0 && (
                                <div className="text-[11px] font-bold text-emerald-700">
                                  Save {line.savingsPercentage}% (
                                  <PriceCell paise={line.monthlySavingsPaise} size="sm" />)
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setReserveTarget({
                                  pharmacyId: stop.pharmacyId,
                                  medicineId: line.recommendedMedicineId,
                                  medicineName: line.recommendedBrandName,
                                  pharmacyName: stop.pharmacyName,
                                  pricePaise: line.unitPackPricePaise,
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-semibold min-h-[40px]"
                            >
                              <Clock className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Hold 3h</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}

                {/* Unstocked Items (Catalog Benchmark + Missing Medicine Broadcast) */}
                {result.unstockedItems.length > 0 && (
                  <div className="bg-amber-50/70 border border-amber-300 rounded-3xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                      <Radio className="w-4 h-4 text-amber-600" />
                      <span>
                        Not Currently Confirmed In Stock Nearby ({result.unstockedItems.length})
                      </span>
                    </div>
                    <div className="divide-y divide-amber-200/70">
                      {result.unstockedItems.map((line) => (
                        <div
                          key={line.prescribedMedicineId}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="text-sm font-bold text-slate-900">
                              {line.prescribedBrandName} → {line.recommendedBrandName}
                            </div>
                            <div className="text-xs text-slate-600">
                              Catalog best rate: <PriceCell paise={line.optimizedMonthlyPaise} /> / mo
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setMissingMedicineName(line.recommendedBrandName)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold min-h-[40px] shrink-0"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>Broadcast Request</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          )}

          {/* Mandatory Clinical Notice */}
          <ClinicalNotice />
        </div>

        {/* Right Column: Comparative Summary */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-card sticky top-24 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-extrabold text-slate-900">
                Optimized Basket Summary
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                {result?.summary.savingsPercentage ?? 0}% Saved
              </span>
            </div>

            {/* Visual Cost Comparison Progress Bar */}
            <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Branded MRP vs Generic Plan</span>
                <span className="font-bold text-emerald-700">
                  {result?.summary.savingsPercentage ?? 0}% lower
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-500"
                    style={{
                      width: `${Math.max(
                        10,
                        Math.min(100, 100 - (result?.summary.savingsPercentage ?? 0))
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span>Optimized Cost</span>
                  <span>Branded Baseline (100%)</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {/* 1. Branded MRP */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-slate-600">
                    Current Branded MRP
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    Baseline
                  </span>
                </div>
                <div className="text-xl font-bold text-slate-800">
                  <PriceCell paise={result?.summary.baselineMonthlyPaise ?? 0} />
                  <span className="text-xs font-normal text-slate-500 ml-1">/ month</span>
                </div>
              </div>

              {/* 2. Optimized Basket Cost */}
              <div className="p-4 rounded-2xl bg-emerald-50/90 border-2 border-emerald-500 shadow-sm ring-4 ring-emerald-500/10">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-emerald-950 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    Optimized Plan ({result?.summary.stopsCount ?? 0} stops)
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                    {result?.summary.savingsPercentage ?? 0}% off
                  </span>
                </div>
                <div className="text-2xl font-black text-emerald-900">
                  <PriceCell paise={result?.summary.optimizedInStockMonthlyPaise ?? 0} />
                  <span className="text-xs font-normal text-emerald-700 ml-1">/ month</span>
                </div>
              </div>
            </div>

            {/* Savings Highlight */}
            <div className="bg-medical-hero rounded-2xl p-5 text-white shadow-md">
              <div className="flex items-center gap-1.5 text-emerald-200 text-xs font-semibold mb-1">
                <TrendingDown className="w-4 h-4" /> Realized Monthly Savings
              </div>
              <div className="text-3xl font-extrabold tracking-tight mb-2">
                <PriceCell paise={result?.summary.monthlySavingsPaise ?? 0} />
              </div>
              <div className="text-xs text-emerald-100 border-t border-white/15 pt-2.5 flex items-center justify-between">
                <span>Annualized Family Savings:</span>
                <span className="font-bold text-white">
                  <PriceCell paise={result?.summary.annualSavingsPaise ?? 0} /> / yr
                </span>
              </div>
            </div>

            <div className="text-xs text-slate-500 space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <div className="flex justify-between">
                <span>Mode:</span>
                <strong className="text-slate-800">{mode.replace('_', ' ')}</strong>
              </div>
              <div className="flex justify-between">
                <span>Nearby Radius:</span>
                <strong className="text-slate-800">{radiusKm} km</strong>
              </div>
              <div className="flex justify-between">
                <span>Stock Coverage:</span>
                <strong className="text-slate-800">
                  {result?.summary.coveredItemsCount ?? 0} / {result?.summary.totalItemsCount ?? 0} items
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hold 3h Reservation Modal */}
      <ReservationModal
        isOpen={Boolean(reserveTarget)}
        onClose={() => setReserveTarget(null)}
        pharmacyId={reserveTarget?.pharmacyId}
        medicineId={reserveTarget?.medicineId}
        medicineName={reserveTarget?.medicineName || ''}
        pharmacyName={reserveTarget?.pharmacyName || ''}
        pricePaise={reserveTarget?.pricePaise || 0}
      />

      {/* Missing Medicine Broadcast Modal */}
      <MissingMedicineModal
        isOpen={Boolean(missingMedicineName)}
        onClose={() => setMissingMedicineName(null)}
        initialMedicineName={missingMedicineName || ''}
        initialCoords={coords}
      />
    </main>
  );
};
