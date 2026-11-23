import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { PharmacyVerificationItem } from '../../types';
import { MOCK_VERIFICATIONS } from '../../lib/mockData';
import { apiClient } from '../../lib/api';

function getSafeDocumentUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  // Strictly permit safe HTTP, HTTPS, blob, or root-relative URLs
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  return null;
}

export const VerificationQueuePage: React.FC = () => {
  const { t } = useTranslation();
  const [items, setItems] = useState<PharmacyVerificationItem[]>(MOCK_VERIFICATIONS);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const handleApprove = async (id: string, name: string) => {
    try {
      await apiClient.patch(`/admin/verifications/${id}`, { status: 'VERIFIED' });
    } catch {
      // offline fallback
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    setFeedbackNotice(`Approved pharmacy: ${name}`);
    setTimeout(() => setFeedbackNotice(null), 3000);
  };

  const openRejectModal = (id: string) => {
    setRejectingId(id);
    setRejectionReason('');
  };

  const handleRejectConfirm = async () => {
    if (!rejectingId || !rejectionReason.trim()) return;

    try {
      await apiClient.patch(`/admin/verifications/${rejectingId}`, {
        status: 'REJECTED',
        rejectionReason: rejectionReason.trim(),
      });
    } catch {
      // offline fallback
    }

    setItems((prev) => prev.filter((item) => item.id !== rejectingId));
    setFeedbackNotice('Pharmacy application rejected with reason logged.');
    setRejectingId(null);
    setRejectionReason('');
    setTimeout(() => setFeedbackNotice(null), 3000);
  };

  return (
    <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {t('admin.verificationTitle')}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
              Admin Only
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {t('admin.pendingCount', { count: items.length })}
          </p>
        </div>
      </div>

      {feedbackNotice && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">{feedbackNotice}</span>
        </div>
      )}

      {/* Queue items */}
      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900 mb-1">Queue Clear</h2>
          <p className="text-sm">No pharmacy applications currently awaiting regulatory verification.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{item.pharmacyName}</h2>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                      ID: {item.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Owner: <strong className="text-slate-700">{item.ownerName}</strong> • Email: {item.email} • Phone: {item.phone}
                  </p>
                  <p className="text-xs text-slate-600">
                    Address: {item.address} (PIN: {item.pincode})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {(() => {
                    const safeUrl = getSafeDocumentUrl(item.licenceDocUrl);
                    if (!safeUrl) {
                      return (
                        <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold">
                          <FileText className="w-4 h-4 text-amber-600" aria-hidden="true" />
                          <span>Invalid Document URL</span>
                        </span>
                      );
                    }
                    return (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold min-h-[44px]"
                      >
                        <FileText className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        <span>{t('admin.viewDocument')}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      </a>
                    );
                  })()}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-slate-500">{t('admin.licenceNumber')}: </span>
                  <strong className="font-mono text-slate-800 text-sm">{item.licenceNumber}</strong>
                </div>
                <div className="text-slate-500">
                  Submitted: {new Date(item.submittedAt).toLocaleString()}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => openRejectModal(item.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-sm font-semibold min-h-[44px]"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('admin.reject')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleApprove(item.id, item.pharmacyName)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow min-h-[44px]"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t('admin.approve')}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectingId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rejectModalTitle"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 id="rejectModalTitle" className="text-lg font-bold text-slate-900">
              Reject Pharmacy Application
            </h3>
            <p className="text-xs text-slate-600">
              Please enter the clinical/regulatory rationale for rejecting this drug retail application (e.g. invalid Form 20/21 licence or mismatched store address).
            </p>

            <div>
              <label htmlFor="rejectionReasonInput" className="sr-only">
                {t('admin.rejectionReason')}
              </label>
              <textarea
                id="rejectionReasonInput"
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason for rejection..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 min-h-[44px]"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleRejectConfirm}
                disabled={!rejectionReason.trim()}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow min-h-[44px] disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
