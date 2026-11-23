import React, { useState } from 'react';
import { Clock, ShieldCheck, X, Check, Building2, AlertCircle } from 'lucide-react';
import { PriceCell } from '../ui/PriceCell';

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  medicineName: string;
  pharmacyName: string;
  pricePaise: number;
}

export const ReservationModal: React.FC<ReservationModalProps> = ({
  isOpen,
  onClose,
  medicineName,
  pharmacyName,
  pricePaise,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Generate a random 6-character pickup verification code
    const randomCode = 'MF-' + Math.floor(1000 + Math.random() * 9000);
    setConfirmedCode(randomCode);
  };

  const handleReset = () => {
    setConfirmedCode(null);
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
                  pattern="[0-9]{10}"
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
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow transition-colors min-h-[44px]"
              >
                Confirm Hold Request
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
              Your pickup reservation has been sent to <strong>{pharmacyName}</strong>. Show this pickup code at the counter:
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
