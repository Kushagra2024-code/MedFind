import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Badge } from './Badge';
import { FreshnessStatus } from '../../types';

export interface FreshnessBadgeProps {
  freshness: FreshnessStatus;
  lastConfirmedAt?: string;
  className?: string;
}

/**
 * FreshnessBadge renders the verified timeliness of stock/price information.
 * Meets WCAG 2.2 AA: Color is NEVER the only signal (explicit icon + descriptive text).
 */
export const FreshnessBadge: React.FC<FreshnessBadgeProps> = ({
  freshness,
  lastConfirmedAt,
  className = '',
}) => {
  const { t } = useTranslation();
  const titleText = lastConfirmedAt ? `Verified: ${new Date(lastConfirmedAt).toLocaleString()}` : undefined;

  switch (freshness) {
    case 'FRESH':
      return (
        <Badge
          variant="success"
          title={titleText}
          aria-label={t('freshness.fresh')}
          role="status"
          className={`border-emerald-300 bg-emerald-50 text-emerald-900 ${className}`}
        >
          <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span>{t('freshness.fresh')}</span>
        </Badge>
      );

    case 'AGING':
      return (
        <Badge
          variant="warning"
          aria-label={t('freshness.aging')}
          role="status"
          className={`border-amber-300 bg-amber-50 text-amber-900 ${className}`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>{t('freshness.aging')}</span>
        </Badge>
      );

    case 'STALE':
    default:
      return (
        <Badge
          variant="danger"
          aria-label={t('freshness.stale')}
          role="status"
          className={`border-red-300 bg-red-50 text-red-900 ${className}`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
          <span>{t('freshness.stale')}</span>
        </Badge>
      );
  }
};
