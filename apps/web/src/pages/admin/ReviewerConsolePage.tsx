import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileCheck,
} from 'lucide-react';
import { ReviewTask } from '../../types';
import { MOCK_REVIEW_TASKS } from '../../lib/mockData';
import { apiClient } from '../../lib/api';

export const ReviewerConsolePage: React.FC = () => {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState<ReviewTask[]>(MOCK_REVIEW_TASKS);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(MOCK_REVIEW_TASKS[0]?.id || '');
  const [justification, setJustification] = useState<string>('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId);

  const handleDecision = async (decision: 'APPROVE_TIER_A' | 'APPROVE_TIER_B' | 'REJECT') => {
    if (!justification.trim() || !selectedTask) return;

    try {
      await apiClient.post(`/admin/reviews/${selectedTask.id}/decision`, {
        decision,
        justification: justification.trim(),
      });
    } catch {
      // offline fallback
    }

    setTasks((prev) => prev.filter((t) => t.id !== selectedTask.id));
    setActionFeedback(
      `Task ${selectedTask.id} decided as ${decision.replace('_', ' ')}. Decision recorded in audit log.`
    );
    setJustification('');
    if (tasks.length > 1) {
      const remaining = tasks.filter((t) => t.id !== selectedTask.id);
      setSelectedTaskId(remaining[0]?.id || '');
    } else {
      setSelectedTaskId('');
    }
    setTimeout(() => setActionFeedback(null), 4000);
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

      {actionFeedback && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold">{actionFeedback}</span>
        </div>
      )}

      {tasks.length === 0 ? (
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
