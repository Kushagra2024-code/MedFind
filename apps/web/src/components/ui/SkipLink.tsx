import React from 'react';
import { useTranslation } from 'react-i18next';

export interface SkipLinkProps {
  targetId?: string;
  className?: string;
}

/**
 * WCAG 2.2 AA Skip Link: Allows keyboard and assistive technology users
 * to bypass repetitive navigation landmarks directly to the primary content area.
 */
export const SkipLink: React.FC<SkipLinkProps> = ({
  targetId = 'main-content',
  className = '',
}) => {
  const { t } = useTranslation();

  return (
    <a
      href={`#${targetId}`}
      className={`sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-emerald-700 focus:text-white focus:px-4 focus:py-2.5 focus:font-semibold focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 min-h-[44px] min-w-[44px] flex items-center justify-center ${className}`}
    >
      {t('common.skipToContent')}
    </a>
  );
};
