import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  TrendingDown,
  Info,
} from 'lucide-react';
import { SourceBadge } from '../../components/ui/SourceBadge';
import { PriceCell } from '../../components/ui/PriceCell';
import { ClinicalNotice } from '../../components/ui/ClinicalNotice';

interface ComparisonRow {
  drugCategory: string;
  brandName: string;
  brandMrpPaise: number;
  genericBrandName: string;
  genericMrpPaise: number;
  pmbjpName: string;
  pmbjpPricePaise: number;
  localStorePricePaise: number;
  savingsVsBrandPercent: number;
}

const COMPARISON_DATA: ComparisonRow[] = [
  {
    drugCategory: 'Paracetamol 650mg (15 Tablets)',
    brandName: 'Dolo 650',
    brandMrpPaise: 3350,
    genericBrandName: 'Pacimol 650',
    genericMrpPaise: 2400,
    pmbjpName: 'PMBJP Paracetamol 650mg',
    pmbjpPricePaise: 650,
    localStorePricePaise: 3100,
    savingsVsBrandPercent: 80,
  },
  {
    drugCategory: 'Amoxicillin + Clavulanic Acid 625mg (10 Tablets)',
    brandName: 'Augmentin 625 Duo',
    brandMrpPaise: 20450,
    genericBrandName: 'Moxikind-CV 625',
    genericMrpPaise: 11000,
    pmbjpName: 'PMBJP Amox-Clav 625mg',
    pmbjpPricePaise: 5400,
    localStorePricePaise: 19500,
    savingsVsBrandPercent: 73,
  },
  {
    drugCategory: 'Metformin 500mg (20 Tablets)',
    brandName: 'Glycomet 500',
    brandMrpPaise: 2450,
    genericBrandName: 'Obimet 500',
    genericMrpPaise: 1800,
    pmbjpName: 'PMBJP Metformin 500mg',
    pmbjpPricePaise: 700,
    localStorePricePaise: 2200,
    savingsVsBrandPercent: 71,
  },
  {
    drugCategory: 'Telmisartan 40mg (15 Tablets)',
    brandName: 'Telma 40',
    brandMrpPaise: 14200,
    genericBrandName: 'Telpres 40',
    genericMrpPaise: 8500,
    pmbjpName: 'PMBJP Telmisartan 40mg',
    pmbjpPricePaise: 2250,
    localStorePricePaise: 13500,
    savingsVsBrandPercent: 84,
  },
  {
    drugCategory: 'Pantoprazole 40mg (15 Tablets)',
    brandName: 'Pan 40',
    brandMrpPaise: 15500,
    genericBrandName: 'Pantocid 40',
    genericMrpPaise: 12000,
    pmbjpName: 'PMBJP Pantoprazole 40mg',
    pmbjpPricePaise: 2700,
    localStorePricePaise: 14500,
    savingsVsBrandPercent: 82,
  },
];

export const PriceComparePage: React.FC = () => {
  const { t } = useTranslation();
  const [selectedRow, setSelectedRow] = useState<ComparisonRow | null>(COMPARISON_DATA[0]);

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-medical-hero rounded-3xl p-6 sm:p-8 text-white shadow-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-semibold mb-2.5">
            <TrendingDown className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            <span>NPPA Ceiling &amp; Jan Aushadhi Rate Index</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {t('comparePage.title')}
          </h1>
          <p className="text-sm text-emerald-100/90 mt-1 max-w-3xl leading-relaxed">
            {t('comparePage.subtitle')}
          </p>
        </div>
        <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm text-center shrink-0">
          <span className="block text-2xl font-extrabold text-emerald-300 leading-none">78%</span>
          <span className="text-[11px] text-emerald-100 font-semibold mt-1 block">Avg PMBJP Savings</span>
        </div>
      </div>

      {/* Mandatory Clinical Notice */}
      <ClinicalNotice />

      {/* Comparison Table */}
      <section className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">Comprehensive Medicine Price Comparison across brands, generics, and PMBJP</caption>
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <th scope="col" className="p-4 sm:px-6 py-4">Medicine &amp; Strength</th>
                <th scope="col" className="p-4 sm:px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <span>{t('comparePage.brandColumn')}</span>
                    <SourceBadge source="OFFICIAL" />
                  </div>
                </th>
                <th scope="col" className="p-4 sm:px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <span>{t('comparePage.genericColumn')}</span>
                    <SourceBadge source="STORE_REPORTED" />
                  </div>
                </th>
                <th scope="col" className="p-4 sm:px-6 py-4 bg-emerald-50/50">
                  <div className="flex flex-col gap-1">
                    <span className="text-emerald-900">{t('comparePage.pmbjpColumn')}</span>
                    <SourceBadge source="OFFICIAL" />
                  </div>
                </th>
                <th scope="col" className="p-4 sm:px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <span>{t('comparePage.localStoreColumn')}</span>
                    <SourceBadge source="STORE_REPORTED" />
                  </div>
                </th>
                <th scope="col" className="p-4 sm:px-6 py-4 text-center">Max Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {COMPARISON_DATA.map((row) => (
                <tr
                  key={row.drugCategory}
                  onClick={() => setSelectedRow(row)}
                  className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                    selectedRow?.drugCategory === row.drugCategory ? 'bg-emerald-50/30' : ''
                  }`}
                >
                  <th scope="row" className="p-4 sm:px-6 py-4 font-bold text-slate-900">
                    {row.drugCategory}
                  </th>
                  <td className="p-4 sm:px-6 py-4">
                    <div className="font-medium text-slate-800">{row.brandName}</div>
                    <PriceCell paise={row.brandMrpPaise} size="md" />
                  </td>
                  <td className="p-4 sm:px-6 py-4">
                    <div className="font-medium text-slate-700">{row.genericBrandName}</div>
                    <PriceCell paise={row.genericMrpPaise} size="md" />
                  </td>
                  <td className="p-4 sm:px-6 py-4 bg-emerald-50/40">
                    <div className="font-bold text-emerald-900">{row.pmbjpName}</div>
                    <PriceCell paise={row.pmbjpPricePaise} size="lg" className="text-emerald-700" />
                  </td>
                  <td className="p-4 sm:px-6 py-4">
                    <span className="text-xs text-slate-500 block">Retail avg</span>
                    <PriceCell paise={row.localStorePricePaise} size="md" />
                  </td>
                  <td className="p-4 sm:px-6 py-4 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                      <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{row.savingsVsBrandPercent}%</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Provenance Footer Note */}
        <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex items-start gap-2">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{t('comparePage.disclaimer')}</p>
        </div>
      </section>
    </main>
  );
};
