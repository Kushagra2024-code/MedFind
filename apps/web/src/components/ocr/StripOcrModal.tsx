import React, { useState } from 'react';
import { Camera, Upload, Check, AlertTriangle, X, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DetectedMedicineCandidate {
  brandName: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  confidence: number;
}

interface StripOcrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StripOcrModal: React.FC<StripOcrModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  const [step, setStep] = useState<'UPLOAD' | 'SCANNING' | 'CONFIRM'>('UPLOAD');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<DetectedMedicineCandidate | null>(null);

  if (!isOpen) return null;

  const handleSimulateScan = (brand: string, salt: string, strength: string, form: string) => {
    setStep('SCANNING');
    setTimeout(() => {
      setCandidate({
        brandName: brand,
        genericName: salt,
        strength: strength,
        dosageForm: form,
        confidence: 0.94,
      });
      setStep('CONFIRM');
    }, 1200);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      handleSimulateScan('Dolo 650', 'Paracetamol IP', '650 mg', 'Tablet');
    }
  };

  const handleConfirmAndSearch = () => {
    if (!candidate) return;
    onClose();
    // Navigate to citizen search with confirmed query
    navigate(`/?q=${encodeURIComponent(candidate.brandName)}`);
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setCandidate(null);
    setStep('UPLOAD');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
    >
      <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 sm:p-8 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Close OCR Scanner"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-800">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 id="ocr-modal-title" className="text-lg font-bold text-slate-900">
              Scan Medicine Strip / Packaging
            </h2>
            <p className="text-xs text-slate-500">
              Zero-Ambiguity Rule: User confirmation is mandatory before lookup
            </p>
          </div>
        </div>

        {/* Step 1: Upload / Capture */}
        {step === 'UPLOAD' && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-emerald-500 transition-colors bg-slate-50">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700 mb-1">
                Upload or take photo of your medicine strip
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Ensure brand name, strength (e.g. 500mg), and composition are clearly legible
              </p>
              <label className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 cursor-pointer min-h-[44px]">
                Select Image File
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>

            {/* Quick Demo Pre-set Strips */}
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Or test with sample medicine strips:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleSimulateScan('Dolo 650', 'Paracetamol IP', '650 mg', 'Tablet')
                  }
                  className="p-3 text-left border border-slate-200 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-semibold text-slate-700 transition-colors"
                >
                  💊 Dolo 650mg Strip
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSimulateScan('Augmentin 625 Duo', 'Amoxicillin + Clavulanic Acid', '625 mg', 'Tablet')
                  }
                  className="p-3 text-left border border-slate-200 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-semibold text-slate-700 transition-colors"
                >
                  💊 Augmentin 625 Duo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Scanning / OCR Structuring */}
        {step === 'SCANNING' && (
          <div className="py-12 text-center space-y-4">
            <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
            <div>
              <p className="text-sm font-bold text-slate-800">
                Analyzing Medicine Strip Typography...
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Extracting Active Salt Composition, Strength, and Form
              </p>
            </div>
          </div>
        )}

        {/* Step 3: Mandatory User Confirmation Card */}
        {step === 'CONFIRM' && candidate && (
          <div className="space-y-5">
            {/* Safety Alert */}
            <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Mandatory Verification Required:</strong>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  AI OCR can misread printed packaging. Verify that the detected medicine name and strength below exactly match your strip.
                </p>
              </div>
            </div>

            {/* Preview image if uploaded */}
            {previewUrl && (
              <div className="h-32 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                <img src={previewUrl} alt="Uploaded medicine strip" className="h-full w-full object-cover" />
              </div>
            )}

            {/* Extracted Details Card */}
            <div className="border border-emerald-200 bg-emerald-50/50 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
                <span className="text-xs font-semibold text-slate-600">Detected Brand:</span>
                <span className="text-sm font-black text-slate-900">{candidate.brandName}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
                <span className="text-xs font-semibold text-slate-600">Detected Active Salt:</span>
                <span className="text-xs font-bold text-emerald-900">{candidate.genericName}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
                <span className="text-xs font-semibold text-slate-600">Strength:</span>
                <span className="text-xs font-bold text-slate-800">{candidate.strength}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Dosage Form:</span>
                <span className="text-xs font-bold text-slate-800">{candidate.dosageForm}</span>
              </div>
            </div>

            {/* Confirmation CTAs */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleConfirmAndSearch}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition-colors shadow-sm min-h-[44px]"
              >
                <Check className="w-4 h-4" />
                Yes, Details Match — Search
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors min-h-[44px]"
              >
                Retake
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
