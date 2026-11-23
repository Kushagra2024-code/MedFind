import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';

export interface ClinicalNoticeProps {
  className?: string;
  compact?: boolean;
}

/**
 * ClinicalNotice renders a mandatory, persistent disclaimer on every generic substitution view.
 * Required by regulatory compliance and patient safety standards.
 */
export const ClinicalNotice: React.FC<ClinicalNoticeProps> = ({
  className = '',
  compact = false,
}) => {
  const { t } = useTranslation();

  return (
    <aside
      aria-label={t('clinicalNotice.title')}
      role="note"
      className={`rounded-lg border-2 border-amber-300 bg-amber-50 p-3 sm:p-4 text-amber-950 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-sm">
          {!compact && (
            <h4 className="font-semibold text-amber-900 mb-1">
              {t('clinicalNotice.title')}
            </h4>
          )}
          <p className="leading-relaxed text-amber-900">
            {t('clinicalNotice.body')}
          </p>
        </div>
      </div>
    </aside>
  );
};
