import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Calculator, TrendingDown, ArrowRight, ShieldCheck, Printer } from 'lucide-react';
import { MOCK_MEDICINES } from '../../lib/mockData';
import { BasketItem } from '../../types';
import { PriceCell } from '../../components/ui/PriceCell';
import { ClinicalNotice } from '../../components/ui/ClinicalNotice';

export const AffordabilityCalculatorPage: React.FC = () => {
  const { t } = useTranslation();

  // Initial demo basket with chronic / regular medications
  const [basket, setBasket] = useState<BasketItem[]>([
    {
      medicine: MOCK_MEDICINES[0], // Dolo 650 (Paracetamol 650)
      quantityPerDay: 2,
      daysPerMonth: 30,
      monthlyQuantity: 60,
    },
    {
      medicine: MOCK_MEDICINES[4], // Augmentin 625 (Amoxicillin + Clav)
      quantityPerDay: 2,
      daysPerMonth: 10,
      monthlyQuantity: 20,
    },
  ]);

  const [selectedMedicineId, setSelectedMedicineId] = useState<string>('');
  const [dosePerDay, setDosePerDay] = useState<number>(1);
  const [daysCount, setDaysCount] = useState<number>(30);

  const handleAddMedicine = () => {
    if (!selectedMedicineId) return;
    const med = MOCK_MEDICINES.find((m) => m.id === selectedMedicineId);
    if (!med) return;

    if (basket.some((item) => item.medicine.id === med.id)) {
      return; // Already in basket
    }

    const monthlyQty = dosePerDay * daysCount;
    setBasket((prev) => [
      ...prev,
      {
        medicine: med,
        quantityPerDay: dosePerDay,
        daysPerMonth: daysCount,
        monthlyQuantity: monthlyQty,
      },
    ]);
    setSelectedMedicineId('');
  };

  const handleRemove = (medId: string) => {
    setBasket((prev) => prev.filter((item) => item.medicine.id !== medId));
  };

  // Calculations:
  // For each item, unit cost = mrpPaise / packSize (assumed ~10 units/pack standard)
  // Branded MRP total
  // Validated generic substitute (approx 50% discount)
  // Jan Aushadhi (PMBJP) price (approx 75-80% discount or known rate)
  const calculateTotals = () => {
    let brandedTotalPaise = 0;
    let genericTotalPaise = 0;
    let pmbjpTotalPaise = 0;

    for (const item of basket) {
      const units = item.monthlyQuantity;
      const basePackSize = 10;
      const packCount = Math.ceil(units / basePackSize);

      const itemMrp = item.medicine.mrpPaise || 3000;
      brandedTotalPaise += packCount * itemMrp;

      // Typical validated branded generic rate (~45% of MRP)
      genericTotalPaise += Math.round(packCount * itemMrp * 0.45);

      // Typical PMBJP Jan Aushadhi rate (~20% of MRP)
      pmbjpTotalPaise += Math.round(packCount * itemMrp * 0.2);
    }

    const monthlySavingsPaise = Math.max(0, brandedTotalPaise - pmbjpTotalPaise);
    const annualSavingsPaise = monthlySavingsPaise * 12;
    const savingsPercent =
      brandedTotalPaise > 0 ? Math.round((monthlySavingsPaise / brandedTotalPaise) * 100) : 0;

    return {
      brandedTotalPaise,
      genericTotalPaise,
      pmbjpTotalPaise,
      monthlySavingsPaise,
      annualSavingsPaise,
      savingsPercent,
    };
  };

  const totals = calculateTotals();

  return (
    <main id="main-content" className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-teal-800 to-emerald-900 rounded-3xl p-6 sm:p-10 text-white shadow-md mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-700/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold uppercase tracking-wider mb-3">
          <Calculator className="w-3.5 h-3.5" />
          {t('calculator.badge', 'Monthly Medicine Affordability Planner')}
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3">
          Calculate Your Medicine Basket Savings
        </h1>
        <p className="text-emerald-100 max-w-2xl text-sm sm:text-base leading-relaxed">
          Compare your regular family prescriptions across Branded MRP, Validated Generics, and Jan Aushadhi Kendras. Honest estimated vs realised cost comparisons without hidden commissions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Basket Management */}
        <div className="lg:col-span-8 space-y-6">
          {/* Add Medicine to Basket Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Add Medicine to Prescription Basket
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <label htmlFor="medicine-select" className="block text-xs font-semibold text-slate-600 mb-1">
                  Select Medicine
                </label>
                <select
                  id="medicine-select"
                  value={selectedMedicineId}
                  onChange={(e) => setSelectedMedicineId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="">-- Choose from catalog --</option>
                  {MOCK_MEDICINES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.brandName || m.name} ({m.genericName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="dose-select" className="block text-xs font-semibold text-slate-600 mb-1">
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
                <label htmlFor="days-select" className="block text-xs font-semibold text-slate-600 mb-1">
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

            <button
              onClick={handleAddMedicine}
              disabled={!selectedMedicineId}
              className="mt-4 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors min-h-[44px]"
            >
              Add to Basket
            </button>
          </div>

          {/* Current Basket Table */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Your Monthly Basket ({basket.length} {basket.length === 1 ? 'medicine' : 'medicines'})
              </h2>
              {basket.length > 0 && (
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 px-3 py-1.5 rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Summary
                </button>
              )}
            </div>

            {basket.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                Your basket is empty. Select a medicine above to calculate savings.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {basket.map((item) => (
                  <div key={item.medicine.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="font-bold text-slate-900 text-sm">
                        {item.medicine.brandName || item.medicine.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.medicine.genericName} • {item.medicine.strength}
                      </div>
                      <div className="text-xs font-medium text-emerald-800 bg-emerald-50 inline-block px-2 py-0.5 rounded">
                        Published MRP: <PriceCell paise={item.medicine.mrpPaise || 3000} /> / pack
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <div className="text-xs font-semibold text-slate-700">
                            {item.quantityPerDay} / day × {item.daysPerMonth} days
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            {item.monthlyQuantity} units ({Math.ceil(item.monthlyQuantity / 10)} packs/mo)
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRemove(item.medicine.id)}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50"
                        title="Remove from basket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mandatory Clinical Notice */}
          <ClinicalNotice />
        </div>

        {/* Right Column: Comparative Summary */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm sticky top-24 space-y-6">
            <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
              Monthly Cost Comparison
            </h2>

            {/* Three-Tier Comparison Cards */}
            <div className="space-y-3">
              {/* 1. Branded MRP */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-slate-600">Branded MRP Total</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">Retail</span>
                </div>
                <div className="text-xl font-bold text-slate-800">
                  <PriceCell paise={totals.brandedTotalPaise} />
                  <span className="text-xs font-normal text-slate-500 ml-1">/ month</span>
                </div>
              </div>

              {/* 2. Validated Generics */}
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-blue-900">Validated Generic Equivalent</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">~55% off</span>
                </div>
                <div className="text-xl font-bold text-blue-950">
                  <PriceCell paise={totals.genericTotalPaise} />
                  <span className="text-xs font-normal text-blue-700 ml-1">/ month</span>
                </div>
              </div>

              {/* 3. Jan Aushadhi (PMBJP) */}
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 shadow-sm ring-2 ring-emerald-500/10">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-emerald-950 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    Jan Aushadhi Kendra (PMBJP)
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-600 text-white">
                    {totals.savingsPercent}% off
                  </span>
                </div>
                <div className="text-2xl font-black text-emerald-900">
                  <PriceCell paise={totals.pmbjpTotalPaise} />
                  <span className="text-xs font-normal text-emerald-700 ml-1">/ month</span>
                </div>
              </div>
            </div>

            {/* Savings Highlight */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-5 text-white">
              <div className="flex items-center gap-1.5 text-emerald-100 text-xs font-semibold mb-1">
                <TrendingDown className="w-4 h-4" /> Potential Monthly Savings
              </div>
              <div className="text-3xl font-extrabold tracking-tight mb-2">
                <PriceCell paise={totals.monthlySavingsPaise} />
              </div>
              <div className="text-xs text-emerald-100 border-t border-emerald-500/40 pt-2 flex items-center justify-between">
                <span>Annualized Family Savings:</span>
                <span className="font-bold text-white"><PriceCell paise={totals.annualSavingsPaise} /> / yr</span>
              </div>
            </div>

            {/* Next Steps */}
            <Link
              to="/nearby"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 transition-colors shadow-sm min-h-[44px]"
            >
              Find Nearest Kendra to Buy <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};
