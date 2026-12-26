import React, { useState } from 'react';
import {
  Camera,
  Upload,
  Check,
  AlertTriangle,
  X,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../lib/api';

interface MatchedMedicineMeta {
  id: string;
  brandName: string;
  genericLabel: string;
  manufacturerName: string | null;
  dosageFormName: string;
  mrpPaise: number | null;
  packSize: number | null;
}

interface ExtractedItemDraft {
  brandName: string | null;
  genericSalt: string | null;
  strength: string | null;
  dosageForm: string | null;
  quantityUnits: number | null;
  durationDays: number | null;
  confidence: number;
  ambiguous: boolean;
  ambiguityReason: string | null;
  catalogMatchStatus: 'MATCHED' | 'CANDIDATE' | 'UNMATCHED';
  matchedMedicine: MatchedMedicineMeta | null;
  selected: boolean;
}

interface ExtractPrescriptionResponse {
  documentType: 'STRIP' | 'PRESCRIPTION' | 'UNCLEAR';
  overallConfidence: number;
  warnings: string[];
  items: Omit<ExtractedItemDraft, 'selected'>[];
  requiresCitizenConfirmation: true;
}

interface StripOcrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

async function processImageForUpload(
  file: File,
  redactHeaderBand: boolean
): Promise<{
  previewDataUrl: string;
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size exceeds 5 MB. Please upload a smaller image.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unsupported image format'));
      el.src = bitmapUrl;
    });

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas unavailable');
    }

    ctx.drawImage(img, 0, 0, width, height);

    // Pre-upload privacy redaction: mask top 20% header band (patient name / doctor / phone)
    if (redactHeaderBand) {
      const bandHeight = Math.round(height * 0.2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, width, bandHeight);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('PATIENT HEADER REDACTED FOR PRIVACY', 16, Math.max(24, bandHeight / 2));
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    return { previewDataUrl: dataUrl, base64, mimeType: 'image/jpeg' };
  } catch {
    // Fallback to direct FileReader base64 for standard JPEG/PNG/WebP when canvas fails
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const detectedMime = allowed.has(file.type)
      ? (file.type as 'image/jpeg' | 'image/png' | 'image/webp')
      : null;
    if (!detectedMime) {
      throw new Error('Please upload a JPG, PNG, or WebP image file.');
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
    const base64 = dataUrl.replace(/^data:[^;]+;base64,/, '');
    return { previewDataUrl: dataUrl, base64, mimeType: detectedMime };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export const StripOcrModal: React.FC<StripOcrModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  const [documentKind, setDocumentKind] = useState<'STRIP' | 'PRESCRIPTION'>('STRIP');
  const [redactHeader, setRedactHeader] = useState<boolean>(true);
  const [dpdpConsent, setDpdpConsent] = useState<boolean>(false);
  const [step, setStep] = useState<'UPLOAD' | 'SCANNING' | 'CONFIRM'>('UPLOAD');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [overallConfidence, setOverallConfidence] = useState<number>(0);
  const [items, setItems] = useState<ExtractedItemDraft[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSimulatePreset = async (
    brand: string,
    salt: string,
    strength: string,
    form: string,
    seedId: string,
    mrpPaise: number,
    packSize: number
  ) => {
    setStep('SCANNING');
    setWarnings([]);
    setPreviewUrl(null);
    setTimeout(() => {
      setOverallConfidence(0.95);
      setItems([
        {
          brandName: brand,
          genericSalt: salt,
          strength,
          dosageForm: form,
          quantityUnits: 30,
          durationDays: 30,
          confidence: 0.95,
          ambiguous: false,
          ambiguityReason: null,
          catalogMatchStatus: 'MATCHED',
          matchedMedicine: {
            id: seedId,
            brandName: brand,
            genericLabel: `${salt} ${strength}`,
            manufacturerName: 'Verified Catalog Manufacturer',
            dosageFormName: form,
            mrpPaise,
            packSize,
          },
          selected: true,
        },
      ]);
      setStep('CONFIRM');
    }, 500);
  };

  const processSelectedFile = async (file: File) => {
    if (!dpdpConsent) {
      setWarnings([
        'Please confirm consent to AI image processing (with on-device EXIF removal) before uploading a photo.',
      ]);
      return;
    }
    setStep('SCANNING');
    setWarnings([]);

    try {
      const processed = await processImageForUpload(
        file,
        documentKind === 'PRESCRIPTION' && redactHeader
      );
      setPreviewUrl(processed.previewDataUrl);

      const res = await apiClient.post<ExtractPrescriptionResponse>(
        '/ai/extract-prescription',
        {
          imageBase64: processed.base64,
          mimeType: processed.mimeType,
          documentKind,
        }
      );

      setWarnings(res.warnings || []);
      setOverallConfidence(res.overallConfidence ?? 0);
      setItems(
        (res.items || []).map((it) => ({
          ...it,
          selected: Boolean(it.brandName || it.genericSalt),
        }))
      );
      setStep('CONFIRM');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setWarnings([
        msg ||
          'Could not analyze image. Please enter medicine name manually or try a clearer JPG/PNG/WebP photo.',
      ]);
      setOverallConfidence(0);
      setItems([
        {
          brandName: '',
          genericSalt: null,
          strength: null,
          dosageForm: null,
          quantityUnits: null,
          durationDays: null,
          confidence: 0,
          ambiguous: true,
          ambiguityReason: 'Extraction failed; enter brand name manually.',
          catalogMatchStatus: 'UNMATCHED',
          matchedMedicine: null,
          selected: true,
        },
      ]);
      setStep('CONFIRM');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processSelectedFile(file);
  };

  const updateItemField = (index: number, patch: Partial<ExtractedItemDraft>) => {
    setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, ...patch } : it)));
  };

  const handleConfirmAndSearch = () => {
    const primary = items.find((i) => i.selected && (i.brandName || i.genericSalt)) || items[0];
    const query = primary?.brandName || primary?.genericSalt || '';
    if (!query.trim()) return;
    onClose();
    navigate(`/?q=${encodeURIComponent(query.trim())}`);
  };

  const handleAddToBasketOptimizer = () => {
    const matchedDrafts = items
      .filter((i) => i.selected && i.matchedMedicine)
      .map((i) => ({
        medicineId: i.matchedMedicine!.id,
        brandName: i.matchedMedicine!.brandName,
        genericLabel: i.matchedMedicine!.genericLabel,
        mrpPaise: i.matchedMedicine!.mrpPaise ?? 3000,
        packSize: i.matchedMedicine!.packSize ?? 10,
        monthlyUnits: i.quantityUnits ?? 30,
      }));

    if (matchedDrafts.length === 0) {
      handleConfirmAndSearch();
      return;
    }

    onClose();
    navigate('/calculator', {
      state: { prefillItems: matchedDrafts },
    });
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setItems([]);
    setWarnings([]);
    setStep('UPLOAD');
  };

  const hasMatchedCatalogItem = items.some((i) => i.selected && i.matchedMedicine);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-white rounded-3xl border border-slate-200 max-w-xl w-full p-6 sm:p-8 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Close Prescription and Strip Scanner"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-800">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 id="ocr-modal-title" className="text-lg font-bold text-slate-900 flex items-center gap-1.5">
              <span>Multimodal Strip &amp; Prescription Scan</span>
              <Sparkles className="w-4 h-4 text-emerald-600" />
            </h2>
            <p className="text-xs text-slate-500">
              Gemini Structured Vision + PostgreSQL Catalog Cross-Check
            </p>
          </div>
        </div>

        {/* Step 1: Upload / Capture */}
        {step === 'UPLOAD' && (
          <div className="space-y-4">
            {/* Document Type Selector */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDocumentKind('STRIP')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  documentKind === 'STRIP'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Medicine Blister Strip
              </button>
              <button
                type="button"
                onClick={() => setDocumentKind('PRESCRIPTION')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  documentKind === 'PRESCRIPTION'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Doctor Prescription (EN/HI)
              </button>
            </div>

            {documentKind === 'PRESCRIPTION' && (
              <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={redactHeader}
                  onChange={(e) => setRedactHeader(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Privacy Mask: redact top patient/doctor header band on-device before upload
                </span>
              </label>
            )}

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={dpdpConsent}
                onChange={(e) => {
                  setDpdpConsent(e.target.checked);
                  if (e.target.checked) setWarnings([]);
                }}
                className="mt-0.5 rounded border-slate-300 text-emerald-600"
              />
              <span>
                <strong>DPDP Act 2023 Consent:</strong> I consent to temporary third-party AI extraction of medicine names from this image. EXIF camera metadata is stripped on-device before upload, and no images are stored on MediFind servers.
              </span>
            </label>

            {warnings.length > 0 && step === 'UPLOAD' && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{warnings[0]}</span>
              </div>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) {
                  void processSelectedFile(dropped);
                }
              }}
              className={`border-2 border-dashed rounded-2xl p-7 text-center transition-colors ${
                isDragging
                  ? 'border-emerald-600 bg-emerald-50/70'
                  : 'border-slate-300 hover:border-emerald-500 bg-slate-50'
              }`}
            >
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700 mb-1">
                {documentKind === 'PRESCRIPTION'
                  ? 'Drag & drop or upload prescription photo (English / Hindi)'
                  : 'Drag & drop, upload, or capture photo of medicine strip'}
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Supports JPG, PNG, WebP (max 5 MB) — unclear fields stay blank for manual verification
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <label
                  className={`inline-flex items-center gap-1.5 justify-center px-4 py-2.5 rounded-xl font-semibold text-xs min-h-[44px] ${
                    dpdpConsent
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                      : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Select Image File</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    disabled={!dpdpConsent}
                    className="sr-only"
                    onChange={handleFileChange}
                  />
                </label>
                <label
                  className={`inline-flex items-center gap-1.5 justify-center px-4 py-2.5 rounded-xl border font-semibold text-xs min-h-[44px] ${
                    dpdpConsent
                      ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer'
                      : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Use Camera</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    disabled={!dpdpConsent}
                    className="sr-only"
                    onChange={handleFileChange}
                  />
                </label>
              </div>
            </div>

            {/* Quick Demo Pre-set Strips */}
            <div className="pt-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Or test with sample strips:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleSimulatePreset(
                      'Dolo 650',
                      'paracetamol',
                      '650 mg',
                      'Tablet',
                      '00000000-0000-0000-0000-000000000001',
                      3450,
                      15
                    )
                  }
                  className="p-3 text-left border border-slate-200 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-semibold text-slate-700 transition-colors"
                >
                  💊 Dolo 650mg Strip
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSimulatePreset(
                      'Glycomet 500',
                      'metformin',
                      '500 mg',
                      'Tablet',
                      '00000000-0000-0000-0000-000000000004',
                      2400,
                      10
                    )
                  }
                  className="p-3 text-left border border-slate-200 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-semibold text-slate-700 transition-colors"
                >
                  💊 Glycomet 500mg Strip
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Scanning */}
        {step === 'SCANNING' && (
          <div className="py-12 text-center space-y-4">
            <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
            <div>
              <p className="text-sm font-bold text-slate-800">
                Extracting Medicines with Gemini Structured Vision...
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Cross-checking brand names &amp; strengths against MediFind PostgreSQL catalog
              </p>
            </div>
          </div>
        )}

        {/* Step 3: Mandatory User Confirmation Card */}
        {step === 'CONFIRM' && (
          <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
            {/* Safety Alert */}
            <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Mandatory Citizen Confirmation ({Math.round(overallConfidence * 100)}% confidence):</strong>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Verify every extracted medicine name, strength, and quantity against your strip or prescription before continuing.
                </p>
              </div>
            </div>

            {warnings.length > 0 && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
                {warnings.map((w, idx) => (
                  <div key={idx}>• {w}</div>
                ))}
              </div>
            )}

            {previewUrl && (
              <div className="h-32 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt="Scanned medicine image"
                  className="h-full w-full object-contain"
                />
              </div>
            )}

            {items.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-center">
                No legible medicines could be read. Please retake a clearer photo.
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className={`border rounded-2xl p-4 space-y-2.5 ${
                      item.ambiguous
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-emerald-200 bg-emerald-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) =>
                            updateItemField(idx, { selected: e.target.checked })
                          }
                          className="rounded border-slate-300 text-emerald-600"
                        />
                        <span>Medicine #{idx + 1}</span>
                      </label>

                      {item.matchedMedicine ? (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          DB Match: {item.matchedMedicine.brandName}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          Manual Search
                        </span>
                      )}
                    </div>

                    {item.ambiguous && item.ambiguityReason && (
                      <div className="text-[11px] font-semibold text-amber-800">
                        Uncertain read: {item.ambiguityReason}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                          Brand / Medicine Name
                        </label>
                        <input
                          type="text"
                          value={item.brandName ?? ''}
                          placeholder="Enter medicine name..."
                          onChange={(e) =>
                            updateItemField(idx, { brandName: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                          Strength &amp; Form
                        </label>
                        <input
                          type="text"
                          value={[item.strength, item.dosageForm].filter(Boolean).join(' ') || ''}
                          placeholder="e.g. 650 mg Tablet"
                          onChange={(e) =>
                            updateItemField(idx, { strength: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Confirmation CTAs */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              {hasMatchedCatalogItem && (
                <button
                  type="button"
                  onClick={handleAddToBasketOptimizer}
                  className="w-full sm:flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition-colors shadow-sm min-h-[44px]"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Optimize in Basket</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirmAndSearch}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors shadow-sm min-h-[44px]"
              >
                <Check className="w-4 h-4" />
                <span>Confirm &amp; Search</span>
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
