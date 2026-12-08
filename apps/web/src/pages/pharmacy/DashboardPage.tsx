import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Upload,
  Search,
  CheckCircle2,
  AlertTriangle,
  Save,
  Package,
  Edit2,
} from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import { useAuth } from '../../hooks/useAuth';
import { FreshnessBadge } from '../../components/ui/FreshnessBadge';
import { PriceCell } from '../../components/ui/PriceCell';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, isLoading, updateStock, updatePrice, isUpdatingStock, isUpdatingPrice } = useInventory(user?.pharmacyId);

  const [searchFilter, setSearchFilter] = useState('');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editedPriceRupees, setEditedPriceRupees] = useState<string>('');
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  const inventory = data?.inventory || [];

  const filteredInventory = inventory.filter(
    (item) =>
      item.medicineName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (item.brandName && item.brandName.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  const totalCount = inventory.length;
  const inStockCount = inventory.filter((i) => i.inStock).length;
  const outOfStockCount = totalCount - inStockCount;

  // Toggle inStock
  const handleStockToggle = async (id: string, currentVal: boolean) => {
    try {
      await updateStock({ id, inStock: !currentVal });
      setSaveSuccessNotice(`Stock status updated`);
      setTimeout(() => setSaveSuccessNotice(null), 2500);
    } catch {
      // error handled in hook
    }
  };

  // Start editing price
  const startEditPrice = (id: string, currentPaise: number) => {
    setEditingPriceId(id);
    setEditedPriceRupees((currentPaise / 100).toFixed(2));
  };

  // Commit price update
  const handlePriceSave = async (id: string) => {
    const parsedRupees = parseFloat(editedPriceRupees);
    if (!isNaN(parsedRupees) && parsedRupees >= 0) {
      const paise = Math.round(parsedRupees * 100);
      await updatePrice({ id, pricePaise: paise });
      setEditingPriceId(null);
      setSaveSuccessNotice('Price updated successfully');
      setTimeout(() => setSaveSuccessNotice(null), 2500);
    }
  };

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner with Verification Status */}
      <section className="bg-medical-hero rounded-3xl p-6 sm:p-8 text-white shadow-elevated flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t('pharmacy.dashboardTitle')}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-emerald-200 border border-white/20">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>{t('pharmacy.verified')}</span>
            </span>
          </div>
          <p className="text-sm text-emerald-100/90">
            Store ID: <span className="font-mono text-white font-semibold">{user?.pharmacyId || 'pharm-sanjeevani-01'}</span> • Live stock and pricing updates reflect immediately in citizen searches.
          </p>
        </div>

        <div>
          <Link
            to="/pharmacy/upload"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 font-bold text-sm shadow-sm transition-colors min-h-[44px] min-w-[44px]"
          >
            <Upload className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>{t('pharmacy.uploadCsv')}</span>
          </Link>
        </div>
      </section>

      {/* Stats Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Package className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">{t('pharmacy.totalSkus')}</span>
            <div className="text-2xl font-bold text-slate-900">{totalCount}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">{t('pharmacy.inStockCount')}</span>
            <div className="text-2xl font-bold text-emerald-700">{inStockCount}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Out of Stock / Depleted</span>
            <div className="text-2xl font-bold text-amber-800">{outOfStockCount}</div>
          </div>
        </div>
      </section>

      {saveSuccessNotice && (
        <div role="status" className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          <span>{saveSuccessNotice}</span>
        </div>
      )}

      {/* Inventory Table Container */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-4 sm:p-6">
        {/* Search inside table */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter by medicine or brand..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
            />
          </div>

          <span className="text-xs text-slate-500 font-medium">
            Showing {filteredInventory.length} of {totalCount} items
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">Pharmacy Stock and Price Inventory Table</caption>
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th scope="col" className="p-4">{t('pharmacy.medicineName')}</th>
                  <th scope="col" className="p-4">{t('pharmacy.dosageStrength')}</th>
                  <th scope="col" className="p-4">{t('pharmacy.stockStatus')}</th>
                  <th scope="col" className="p-4">{t('pharmacy.sellingPrice')}</th>
                  <th scope="col" className="p-4">{t('pharmacy.mrp')}</th>
                  <th scope="col" className="p-4">{t('pharmacy.lastConfirmed')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInventory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-4 font-bold text-slate-900">
                      <div>{item.medicineName}</div>
                      {item.brandName && item.brandName !== item.medicineName && (
                        <span className="text-xs font-normal text-slate-500">Brand: {item.brandName}</span>
                      )}
                    </td>
                    <td className="p-4 text-slate-600">
                      <span>{item.dosageForm}</span> • <span>{item.strength}</span>
                    </td>
                    {/* In Stock Toggle Switch */}
                    <td className="p-4">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.inStock}
                        aria-label={`Toggle stock for ${item.medicineName}`}
                        onClick={() => handleStockToggle(item.id, item.inStock)}
                        disabled={isUpdatingStock}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 min-h-[44px] min-w-[44px] p-1 ${
                          item.inStock ? 'bg-emerald-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            item.inStock ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </td>
                    {/* Price edit */}
                    <td className="p-4">
                      {editingPriceId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.01"
                            value={editedPriceRupees}
                            onChange={(e) => setEditedPriceRupees(e.target.value)}
                            className="w-24 px-2 py-1 border border-emerald-500 rounded text-sm font-mono focus:outline-none"
                            aria-label={`Edit price for ${item.medicineName}`}
                          />
                          <button
                            type="button"
                            onClick={() => handlePriceSave(item.id)}
                            disabled={isUpdatingPrice}
                            aria-label="Save price"
                            className="p-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
                          >
                            <Save className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEditPrice(item.id, item.pricePaise)}
                          className="group flex items-center gap-1.5 hover:text-emerald-700 min-h-[44px]"
                          aria-label={`Change price from ₹${(item.pricePaise / 100).toFixed(2)}`}
                        >
                          <PriceCell paise={item.pricePaise} size="md" />
                          <Edit2 className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-slate-400 group-hover:text-emerald-600 transition-opacity" aria-hidden="true" />
                        </button>
                      )}
                    </td>
                    <td className="p-4 text-slate-500">
                      <PriceCell paise={item.mrpPaise} size="md" strikeThrough={item.pricePaise < item.mrpPaise} />
                    </td>
                    <td className="p-4">
                      <FreshnessBadge freshness={item.freshness} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </main>
  );
};
