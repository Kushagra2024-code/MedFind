import React, { useState } from 'react';
import { Clock, ShieldCheck, X, Check, Building2, AlertCircle } from 'lucide-react';
import { PriceCell } from '../ui/PriceCell';
import { apiClient } from '../../lib/api';

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  pharmacyId?: string;
  medicineId?: string;
  medicineName: string;
  pharmacyName: string;
  pricePaise: number;
}

export const ReservationModal: React.FC<ReservationModalProps> = ({
  isOpen,
  onClose,
  pharmacyId,
  medicineId,
  medicineName,
  pharmacyName,
  pricePaise,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);
  const [confirmedPharmacyName, setConfirmedPharmacyName] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      let targetPharmacyId = pharmacyId;

      if (!targetPharmacyId && medicineId) {
        try {
          const nearby = await apiClient.get<{
            items?: Array<{ id: string; name?: string }>;
            pharmacies?: Array<{ id: string; name?: string }>;
          }>(
            `/pharmacies/nearby?medicineId=${encodeURIComponent(medicineId)}&lat=26.8467&lng=80.9462&radius_m=50000&inStockOnly=true&limit=1`
          );
          const firstMatch = nearby.items?.[0] ?? nearby.pharmacies?.[0];
          targetPharmacyId = firstMatch?.id;
        } catch {
          // Handled below if targetPharmacyId stays unset
        }
      }

      if (!targetPharmacyId) {
        if (IS_DEMO_MODE) {
          setConfirmedCode('MF-' + Math.floor(1000 + Math.random() * 9000));
          setConfirmedPharmacyName(pharmacyName);
          return;
        }
        throw new Error('No live partner pharmacy selected. Use "Find Stock" to choose an in-stock pharmacy.');
      }

      const res = await apiClient.post<{
        success?: boolean;
        data?: { holdCode?: string; pharmacyName?: string };
      }>(
        '/reservations',
        {
          pharmacyId: targetPharmacyId,
          ...(medicineId ? { medicineId } : {}),
          medicineName: medicineName || 'Prescribed Medicine',
          quantity,
          patientName: patientName.trim(),
          patientPhone: phone.trim(),
        }
      );

      const serverCode = res.data?.holdCode;
      if (!serverCode) {
        throw new Error('Reservation service did not return a pickup hold code.');
      }

      setConfirmedCode(serverCode);
      setConfirmedPharmacyName(res.data?.pharmacyName || pharmacyName);
    } catch (err: unknown) {
      if (IS_DEMO_MODE) {
        setConfirmedCode('MF-' + Math.floor(1000 + Math.random() * 9000));
        setConfirmedPharmacyName(pharmacyName);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to place 3-hour hold reservation.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setConfirmedCode(null);
    setConfirmedPharmacyName(null);
    setErrorMsg(null);
    setPatientName('');
    setPhone('');
    setQuantity(1);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reservation-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
    >
      <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 sm:p-8 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={handleReset}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Close Reservation"
        >
          <X className="w-5 h-5" />
        </button>

        {!confirmedCode ? (
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-800">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 id="reservation-modal-title" className="text-lg font-bold text-slate-900">
                  Reserve for 3-Hour Store Hold
                </h2>
                <p className="text-xs text-slate-500">Non-binding reservation • No online payment required</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Medicine:</span>
                <span className="font-bold text-slate-900">{medicineName}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Pharmacy:</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  {pharmacyName}
                </span>
              </div>
              <div className="flex justify-between text-xs border-t border-slate-200 pt-2">
                <span className="text-slate-500">Unit Price:</span>
                <span className="font-bold text-emerald-800">
                  <PriceCell paise={pricePaise} />
                </span>
              </div>
            </div>

            {errorMsg && (
              <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="res-qty" className="block text-xs font-semibold text-slate-700 mb-1">
                  Packs to Reserve
                </label>
                <select
                  id="res-qty"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value={1}>1 Pack</option>
                  <option value={2}>2 Packs</option>
                  <option value={3}>3 Packs</option>
                  <option value={5}>5 Packs</option>
                </select>
              </div>

              <div>
                <label htmlFor="res-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Patient / Caregiver Name
                </label>
                <input
                  id="res-name"
                  type="text"
                  required
                  placeholder="e.g. Suresh Kumar"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="res-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Number (for pickup SMS)
                </label>
                <input
                  id="res-phone"
                  type="tel"
                  required
                  placeholder="10-digit mobile number"
                  pattern="[6-9][0-9]{9}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-start gap-2 p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-900 text-xs">
                <ShieldCheck className="w-4 h-4 flex-shrink-0 text-emerald-700 mt-0.5" />
                <span>
                  The pharmacy will hold this stock for <strong>3 hours</strong> upon confirmation. You pay directly at the counter upon physical collection.
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow transition-colors min-h-[44px] disabled:opacity-60"
              >
                {isSubmitting ? 'Confirming Hold...' : 'Confirm Hold Request'}
              </button>
            </form>
          </div>
        ) : (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-black text-slate-900">
              Hold Request Transmitted!
            </h3>

            <p className="text-xs text-slate-600 max-w-xs mx-auto">
              Your pickup reservation has been sent to <strong>{confirmedPharmacyName || pharmacyName}</strong>. Show this pickup code at the counter:
            </p>

            <div className="p-4 rounded-2xl bg-slate-900 text-white font-mono text-2xl font-bold tracking-widest inline-block shadow-md">
              {confirmedCode}
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-600" />
              <span>Valid for 3 hours from now. Counter payment on pickup.</span>
            </div>

            <button
              onClick={handleReset}
              className="w-full py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-colors min-h-[44px]"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
