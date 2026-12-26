import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { PharmacyVerificationItem } from '../../types';
import { MOCK_VERIFICATIONS } from '../../lib/mockData';
import { apiClient } from '../../lib/api';

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

interface BackendPendingPharmacy {
  id: string;
  name: string;
  addressLine?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  phone?: string | null;
  drugLicenceNo?: string | null;
  verifyStatus?: 'PENDING' | 'VERIFIED' | 'REJECTED';
  createdAt?: string;
  documents?: Array<{ fileUrl?: string | null }>;
  members?: Array<{ user?: { fullName?: string | null; email?: string | null } | null }>;
}

function mapPendingPharmacy(p: BackendPendingPharmacy): PharmacyVerificationItem {
  return {
    id: p.id,
    pharmacyName: p.name,
    ownerName: p.members?.[0]?.user?.fullName || p.name,
    email: p.members?.[0]?.user?.email || '',
    phone: p.phone || '',
    address: [p.addressLine, p.district, p.state].filter(Boolean).join(', '),
    pincode: p.pincode || '',
    lat: 0,
    lng: 0,
    licenceNumber: p.drugLicenceNo || 'Pending',
    licenceDocUrl: p.documents?.[0]?.fileUrl || '',
    submittedAt: p.createdAt || new Date().toISOString(),
    status: p.verifyStatus || 'PENDING',
  };
}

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
  const [items, setItems] = useState<PharmacyVerificationItem[]>(IS_DEMO_MODE ? MOCK_VERIFICATIONS : []);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadPending = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const res = await apiClient.get<{
          pharmacies?: BackendPendingPharmacy[];
          demoQueue?: PharmacyVerificationItem[];
        }>('/admin/pharmacies/pending');
        if (!active) return;
        if (Array.isArray(res.demoQueue) && IS_DEMO_MODE && (!res.pharmacies || res.pharmacies.length === 0)) {
          setItems(res.demoQueue);
        } else {
          setItems((res.pharmacies || []).map(mapPendingPharmacy));
        }
      } catch (err: unknown) {
        if (!active) return;
        if (IS_DEMO_MODE) {
          setItems(MOCK_VERIFICATIONS);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load pending pharmacy applications.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void loadPending();
    return () => {
      active = false;
    };
  }, []);

  const handleApprove = async (id: string, name: string) => {
    setErrorMsg(null);
    try {
      await apiClient.post(`/admin/pharmacies/${id}/verify`, { verifyStatus: 'VERIFIED' });
      setItems((prev) => prev.filter((item) => item.id !== id));
      setFeedbackNotice(`Approved pharmacy: ${name}`);
      setTimeout(() => setFeedbackNotice(null), 3000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to approve pharmacy.');
    }
  };

  const openRejectModal = (id: string) => {
    setRejectingId(id);
    setRejectionReason('');
  };

  const handleRejectConfirm = async () => {
    if (!rejectingId || !rejectionReason.trim()) return;
    setErrorMsg(null);
    try {
      await apiClient.post(`/admin/pharmacies/${rejectingId}/verify`, {
        verifyStatus: 'REJECTED',
        notes: rejectionReason.trim(),
      });
      setItems((prev) => prev.filter((item) => item.id !== rejectingId));
      setFeedbackNotice('Pharmacy application rejected with reason logged.');
      setRejectingId(null);
      setRejectionReason('');
      setTimeout(() => setFeedbackNotice(null), 3000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reject pharmacy application.');
    }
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

      {errorMsg && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">{errorMsg}</span>
        </div>
      )}

      {feedbackNotice && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">{feedbackNotice}</span>
        </div>
      )}

      {/* Queue items */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          Loading pending pharmacy verification requests...
        </div>
      ) : items.length === 0 ? (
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
