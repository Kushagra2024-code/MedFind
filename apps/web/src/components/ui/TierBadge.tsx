import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { Badge } from './Badge';
import { EquivalenceTier } from '../../types';

export interface TierBadgeProps {
  tier: EquivalenceTier;
  showDescription?: boolean;
  validatorName?: string;
  className?: string;
}

/**
 * TierBadge renders clinical equivalence tiers.
 * Hard Rule per MediFind Safety Specification:
 * Tier C is strictly forbidden to be presented to citizens as a substitute.
 * This component will deliberately refuse to render Tier C.
 */
export const TierBadge: React.FC<TierBadgeProps> = ({
  tier,
  showDescription = false,
  validatorName,
  className = '',
}) => {
  const { t } = useTranslation();

  // Tier C safety guard
  if (tier === 'C') {
    if (process.env.NODE_ENV !== 'production') {
      console.error('Clinical Safety Violation: Attempted to render Tier C substitute to citizen.');
    }
    return null;
  }

  if (tier === 'A') {
    return (
      <div className={`inline-flex flex-col gap-0.5 ${className}`}>
        <Badge
          variant="success"
          aria-label={t('tier.tierA')}
          role="status"
          className="border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{t('tier.tierA')}</span>
        </Badge>
        {showDescription && (
          <span className="text-xs text-emerald-800 ml-1">
            {validatorName ? `${t('tier.validatedBy')}: ${validatorName}` : t('tier.tierADesc')}
          </span>
        )}
      </div>
    );
  }

  // Tier B
  return (
    <div className={`inline-flex flex-col gap-0.5 ${className}`}>
      <Badge
        variant="warning"
        aria-label={t('tier.tierB')}
        role="status"
        className="border-amber-400 bg-amber-50 text-amber-950 font-semibold"
      >
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
        <span>{t('tier.tierB')}</span>
      </Badge>
      {showDescription && (
        <span className="text-xs text-amber-800 ml-1">
          {validatorName || t('tier.tierBDesc')}
        </span>
      )}
    </div>
  );
};
