import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowLeft,
  Download,
  Check,
} from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import { useAuth } from '../../hooks/useAuth';
import { InventoryUploadSummary } from '../../types';
import { PriceCell } from '../../components/ui/PriceCell';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export const UploadPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { uploadCsv, isUploadingCsv } = useInventory(user?.pharmacyId);

  const [file, setFile] = useState<File | null>(null);
  const [uploadSummary, setUploadSummary] = useState<InventoryUploadSummary | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedResolutions, setSelectedResolutions] = useState<Record<number, string>>({});
  const [isCommitted, setIsCommitted] = useState(false);

  const selectCsvFile = (picked: File | null) => {
    setUploadError(null);
    if (!picked) return;
    if (!picked.name.toLowerCase().endsWith('.csv') && !picked.type.includes('csv')) {
      setUploadError('Please select a valid .csv file (e.g., medifind_inventory_template.csv).');
      return;
    }
    if (picked.size > 5 * 1024 * 1024) {
      setUploadError('CSV file exceeds the 5 MB upload limit.');
      return;
    }
    setFile(picked);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] || null;
    e.target.value = '';
    selectCsvFile(picked);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const picked = e.dataTransfer.files?.[0] || null;
    selectCsvFile(picked);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploadError(null);

    try {
      const summary = await uploadCsv(file);
      if (!summary || !Array.isArray(summary.rows)) {
        throw new Error('Server returned an unexpected upload response.');
      }
      setUploadSummary(summary);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setUploadError(msg || 'Failed to upload or parse CSV file. Please check the file format.');
    }
  };

  const handleSelectCandidate = (rowNumber: number, candidateId: string) => {
    setSelectedResolutions((prev) => ({
      ...prev,
      [rowNumber]: candidateId,
    }));
  };

  const handleConfirmAndCommit = () => {
    setIsCommitted(true);
    setTimeout(() => {
      navigate('/pharmacy/dashboard');
    }, 1500);
  };

  const downloadSampleTemplate = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,DrugName,Strength,Form,InStock,SellingPriceRupees,MRP\n' +
      'Dolo 650,650mg,Tablet,true,31.00,33.50\n' +
      'Augmentin 625 Duo,625mg,Tablet,true,195.00,204.50\n' +
      'Glycomet 500,500mg,Tablet,true,22.00,24.50\n' +
      'Telma 40,40mg,Tablet,true,135.00,142.00\n';
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'medifind_inventory_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back button */}
      <div>
        <Link
          to="/pharmacy/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Inventory Dashboard</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            {t('upload.title')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t('upload.formatHint')}
          </p>
        </div>

        <button
          type="button"
          onClick={downloadSampleTemplate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-sm min-h-[44px]"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{t('upload.downloadTemplate')}</span>
        </button>
      </div>

      {isCommitted && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold text-sm">Inventory Synced Successfully!</p>
            <p className="text-xs text-emerald-700">Stock updates have been committed to the live MediFind catalog.</p>
          </div>
        </div>
      )}

      {uploadError && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-center gap-3 text-sm font-medium">
          <XCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Upload Box if not uploaded yet */}
      {!uploadSummary && (
        <form onSubmit={handleUploadSubmit} className="bg-white rounded-3xl border border-slate-200 p-8 shadow-card space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-colors ${
              isDragging
                ? 'border-emerald-600 bg-emerald-50/70'
                : 'border-emerald-300 bg-emerald-50/20 hover:bg-emerald-50/40'
            }`}
          >
            <input
              id="csvUploadInput"
              type="file"
              accept=".csv,text/csv,application/vnd.ms-excel"
              onChange={handleFileChange}
              className="sr-only"
            />
            <label htmlFor="csvUploadInput" className="cursor-pointer flex flex-col items-center">
              <UploadCloud className="w-12 h-12 text-emerald-600 mb-3" aria-hidden="true" />
              <span className="text-base font-bold text-slate-900">
                {file ? file.name : t('upload.dropzone')}
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Drag &amp; drop or click to select a .CSV file (max 5 MB) from POS or Excel
              </span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!file || isUploadingCsv}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow min-h-[44px] min-w-[44px] disabled:opacity-50"
            >
              {isUploadingCsv ? <LoadingSpinner size="sm" /> : <FileSpreadsheet className="w-4 h-4" />}
              <span>Process &amp; Preview File</span>
            </button>
          </div>
        </form>
      )}

      {/* Summary and Ambiguous Resolution View */}
      {uploadSummary && (
        <div className="space-y-6">
          {/* Status Breakdown Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                <span className="text-sm font-bold text-emerald-900">{t('upload.matched')}</span>
              </div>
              <span className="text-lg font-bold text-emerald-700">{uploadSummary.matchedCount}</span>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" aria-hidden="true" />
                <span className="text-sm font-bold text-amber-900">{t('upload.ambiguous')}</span>
              </div>
              <span className="text-lg font-bold text-amber-700">{uploadSummary.ambiguousCount}</span>
            </div>

            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-600" aria-hidden="true" />
                <span className="text-sm font-bold text-red-900">{t('upload.rejected')}</span>
              </div>
              <span className="text-lg font-bold text-red-700">{uploadSummary.rejectedCount}</span>
            </div>
          </div>

          {/* Row Items Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {t('upload.previewTitle')}
            </h2>

            <div className="space-y-4">
              {uploadSummary.rows.map((row) => (
                <div
                  key={row.rowNumber}
                  className={`p-4 rounded-xl border ${
                    row.status === 'MATCHED'
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : row.status === 'AMBIGUOUS'
                      ? 'border-amber-200 bg-amber-50/20'
                      : 'border-red-200 bg-red-50/20'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                        Row #{row.rowNumber}
                      </span>
                      <strong className="text-sm font-bold text-slate-900">{row.parsedName}</strong>
                    </div>

                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        row.status === 'MATCHED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : row.status === 'AMBIGUOUS'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-mono mb-2">Raw text: &quot;{row.rawText}&quot;</p>

                  {/* Matched row */}
                  {row.status === 'MATCHED' && row.matchedMedicine && (
                    <div className="text-xs text-emerald-800 flex items-center justify-between">
                      <span>Mapped to: <strong>{row.matchedMedicine.name}</strong> ({row.matchedMedicine.genericName})</span>
                      {row.parsedPrice && <PriceCell paise={row.parsedPrice} size="sm" />}
                    </div>
                  )}

                  {/* Ambiguous candidates selection */}
                  {row.status === 'AMBIGUOUS' && row.candidates && (
                    <div className="mt-3 space-y-2 pt-2 border-t border-amber-200">
                      <span className="text-xs font-bold text-amber-900 block">
                        Select intended formulation to resolve ambiguity:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {row.candidates.map((cand) => (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => handleSelectCandidate(row.rowNumber, cand.id)}
                            className={`p-2.5 rounded-lg border text-left text-xs font-medium transition-all min-h-[44px] flex items-center justify-between ${
                              selectedResolutions[row.rowNumber] === cand.id
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-800 border-slate-300 hover:border-emerald-400'
                            }`}
                          >
                            <span>{cand.name}</span>
                            {selectedResolutions[row.rowNumber] === cand.id && (
                              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Rejected reason */}
                  {row.status === 'REJECTED' && (
                    <div className="text-xs text-red-700">
                      Reason: {row.rejectionReason}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setUploadSummary(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 min-h-[44px]"
              >
                Upload Different File
              </button>

              <button
                type="button"
                onClick={handleConfirmAndCommit}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow min-h-[44px] min-w-[44px]"
              >
                {t('upload.confirmAmbiguous')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
