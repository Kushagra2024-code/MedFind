import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileCheck,
  AlertCircle,
} from 'lucide-react';
import { ReviewTask } from '../../types';
import { MOCK_REVIEW_TASKS } from '../../lib/mockData';
import { apiClient } from '../../lib/api';

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

interface BackendReviewTask {
  id: string;
  kind?: string;
  refId?: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
  decisionNote?: string | null;
}

function mapBackendTask(t: BackendReviewTask): ReviewTask {
  const mappedType: ReviewTask['taskType'] =
    t.kind === 'TIER_B_EDGE'
      ? 'SALT_INTERCHANGE'
      : t.kind === 'POLICY_CHANGE'
        ? 'NTI_REVIEW'
        : 'TIER_B_CLASS';

  const placeholderMedicine = (label: string) => ({
    id: t.refId || t.id,
    name: label,
    genericName: `Reference ID: ${t.refId || t.id}`,
    manufacturer: 'Catalog Record',
    dosageForm: 'Review Item',
    strength: '',
    route: 'ORAL',
    releaseProfile: 'IR',
    isGeneric: false,
    isPmbjp: false,
    mrpPaise: 0,
    compositionSummary: `Kind: ${t.kind || 'CLASS_APPROVAL'} • Ref: ${t.refId || 'N/A'}`,
    ingredients: [],
  });

  return {
    id: t.id,
    taskType: mappedType as ReviewTask['taskType'],
    status: (t.status as ReviewTask['status']) || 'PENDING',
    referenceMedicine: placeholderMedicine(`Review ${t.kind || 'Equivalence'} Task`),
    candidateMedicine: placeholderMedicine(t.refId || 'Pending Clinical Review'),
    parameters: [
      {
        parameterName: 'Task Kind',
        refValue: t.kind || 'CLASS_APPROVAL',
        candValue: t.status || 'PENDING',
        isMatch: t.status === 'APPROVED',
      },
    ],
    reasons: [t.decisionNote || 'Clinical reviewer sign-off required before citizen visibility.'],
    createdAt: t.createdAt || new Date().toISOString(),
  };
}

export const ReviewerConsolePage: React.FC = () => {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState<ReviewTask[]>(IS_DEMO_MODE ? MOCK_REVIEW_TASKS : []);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    IS_DEMO_MODE ? MOCK_REVIEW_TASKS[0]?.id || '' : ''
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justification, setJustification] = useState<string>('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadTasks = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const res = await apiClient.get<{
          tasks?: BackendReviewTask[];
          demoTasks?: ReviewTask[];
        }>('/reviews/tasks?status=PENDING');
        if (!active) return;
        if (Array.isArray(res.demoTasks) && IS_DEMO_MODE && (!res.tasks || res.tasks.length === 0)) {
          setTasks(res.demoTasks);
          setSelectedTaskId(res.demoTasks[0]?.id || '');
        } else {
          const mapped = (res.tasks || []).map(mapBackendTask);
          setTasks(mapped);
          setSelectedTaskId(mapped[0]?.id || '');
        }
      } catch (err: unknown) {
        if (!active) return;
        if (IS_DEMO_MODE) {
          setTasks(MOCK_REVIEW_TASKS);
          setSelectedTaskId(MOCK_REVIEW_TASKS[0]?.id || '');
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load clinical review queue.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void loadTasks();
    return () => {
      active = false;
    };
  }, []);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId);

  const handleDecision = async (decision: 'APPROVE_TIER_A' | 'APPROVE_TIER_B' | 'REJECT') => {
    if (!selectedTask) return;
    const trimmed = justification.trim();
    if (trimmed.length < 5) {
      setErrorMsg('Clinical justification must be at least 5 characters.');
      return;
    }

    setErrorMsg(null);
    const apiStatus = decision === 'REJECT' ? 'REJECTED' : 'APPROVED';
    const decisionNote =
      decision === 'REJECT' ? trimmed : `[${decision}] ${trimmed}`;

    try {
      await apiClient.post(`/reviews/tasks/${selectedTask.id}/decision`, {
        status: apiStatus,
        decisionNote,
      });

      const remaining = tasks.filter((item) => item.id !== selectedTask.id);
      setTasks(remaining);
      setActionFeedback(
        `Task ${selectedTask.id} decided as ${decision.replace('_', ' ')}. Decision recorded in audit log.`
      );
      setJustification('');
      setSelectedTaskId(remaining[0]?.id || '');
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit clinical review decision.');
    }
  };

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-medical-hero rounded-3xl p-6 sm:p-8 text-white shadow-elevated">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {t('reviewer.title')}
          </h1>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-emerald-200 border border-white/20">
            Licensed Pharmacist Gateway
          </span>
        </div>
        <p className="text-sm text-emerald-100/90 mt-1.5 max-w-3xl leading-relaxed">
          {t('reviewer.subtitle')}
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">{errorMsg}</span>
        </div>
      )}

      {actionFeedback && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">{actionFeedback}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          Loading clinical review tasks...
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          <FileCheck className="w-12 h-12 text-emerald-600 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900 mb-1">All Review Tasks Completed</h2>
          <p className="text-sm">There are no pending Tier B clinical equivalence review items.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Task Queue Sidebar */}
          <aside aria-label="Review Task Queue" className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              {t('reviewer.taskQueue')} ({tasks.length})
            </h2>

            <div className="space-y-2">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTaskId(task.id)}
                  className={`w-full p-4 rounded-xl border text-left transition-all min-h-[44px] ${
                    selectedTaskId === task.id
                      ? 'bg-emerald-50/50 border-emerald-500 shadow-sm ring-2 ring-emerald-500/20'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono text-slate-500">{task.id}</span>
                    <span className="font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {task.taskType}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {task.referenceMedicine.name}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <span>vs</span>
                    <span className="text-slate-700 font-medium">{task.candidateMedicine.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* Active Task Details & 8-Parameter Comparison */}
          {selectedTask && (
            <section aria-label="Clinical Comparison" className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              {/* Reference vs Candidate Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('reviewer.referenceMedicine')}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedTask.referenceMedicine.name}
                  </h3>
                  <p className="text-xs text-slate-600 font-mono">
                    {selectedTask.referenceMedicine.compositionSummary}
                  </p>
                  <p className="text-xs text-slate-500">
                    Mfr: {selectedTask.referenceMedicine.manufacturer}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-1">
                  <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                    {t('reviewer.candidateMedicine')}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedTask.candidateMedicine.name}
                  </h3>
                  <p className="text-xs text-slate-600 font-mono">
                    {selectedTask.candidateMedicine.compositionSummary}
                  </p>
                  <p className="text-xs text-slate-500">
                    Mfr: {selectedTask.candidateMedicine.manufacturer}
                  </p>
                </div>
              </div>

              {/* 8 Parameters Side-by-side Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <caption className="sr-only">8 Parameters Clinical Equivalence Comparison</caption>
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-600">
                      <th scope="col" className="p-3">{t('reviewer.parameter')}</th>
                      <th scope="col" className="p-3">{t('reviewer.refValue')}</th>
                      <th scope="col" className="p-3">{t('reviewer.candValue')}</th>
                      <th scope="col" className="p-3 text-center">{t('reviewer.matchStatus')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {selectedTask.parameters.map((param) => (
                      <tr
                        key={param.parameterName}
                        className={param.isMatch ? 'bg-white' : 'bg-amber-50/40'}
                      >
                        <th scope="row" className="p-3 font-semibold text-slate-900">
                          {param.parameterName}
                        </th>
                        <td className="p-3 text-slate-700">{param.refValue}</td>
                        <td className="p-3 text-slate-700">{param.candValue}</td>
                        <td className="p-3 text-center">
                          {param.isMatch ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-xs bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Match</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-800 font-bold text-xs bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Differs</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mandatory Clinical Justification */}
              <div className="space-y-2">
                <label
                  htmlFor="clinicalJustificationInput"
                  className="block text-sm font-bold text-slate-900"
                >
                  {t('reviewer.clinicalJustification')} *
                </label>
                <textarea
                  id="clinicalJustificationInput"
                  rows={3}
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder={t('reviewer.justificationPlaceholder')}
                  required
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-slate-500">
                  Required under regulatory audit. Reviewer identity and justification will be recorded in the immutable audit log.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleDecision('REJECT')}
                  disabled={!justification.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-sm font-semibold min-h-[44px] disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('reviewer.rejectSubstitution')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision('APPROVE_TIER_B')}
                  disabled={!justification.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow min-h-[44px] disabled:opacity-50"
                >
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('reviewer.approveAsTierB')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision('APPROVE_TIER_A')}
                  disabled={!justification.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow min-h-[44px] disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t('reviewer.approveAsTierA')}</span>
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
};
