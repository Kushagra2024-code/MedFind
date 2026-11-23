import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Store, UserCheck } from 'lucide-react';
import { Badge } from './Badge';
import { PriceSource } from '../../types';

export interface SourceBadgeProps {
  source: PriceSource;
  className?: string;
}

/**
 * SourceBadge displays provenance for medicine prices and stock.
 * Distinguishes between Official Government Published, Pharmacy Direct Report, and User Verified.
 */
export const SourceBadge: React.FC<SourceBadgeProps> = ({ source, className = '' }) => {
  const { t } = useTranslation();

  switch (source) {
    case 'OFFICIAL':
      return (
        <Badge
          variant="info"
          aria-label={t('source.official')}
          role="status"
          className={`border-blue-300 bg-blue-50 text-blue-900 ${className}`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
          <span>{t('source.official')}</span>
        </Badge>
      );

    case 'STORE_REPORTED':
      return (
        <Badge
          variant="default"
          aria-label={t('source.storeReported')}
          role="status"
          className={`border-purple-300 bg-purple-50 text-purple-900 ${className}`}
        >
          <Store className="w-3.5 h-3.5 text-purple-700 shrink-0" aria-hidden="true" />
          <span>{t('source.storeReported')}</span>
        </Badge>
      );

    case 'USER_CONFIRMED':
    default:
      return (
        <Badge
          variant="default"
          aria-label={t('source.userConfirmed')}
          role="status"
          className={`border-slate-300 bg-slate-50 text-slate-800 ${className}`}
        >
          <UserCheck className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
          <span>{t('source.userConfirmed')}</span>
        </Badge>
      );
  }
};
