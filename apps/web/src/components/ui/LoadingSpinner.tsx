import React from 'react';
import { useTranslation } from 'react-i18next';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className = '',
  label,
}) => {
  const { t } = useTranslation();
  const text = label || t('common.loading');

  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  }[size];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-2 p-4 ${className}`}
    >
      <div
        className={`${sizeClasses} border-brand-200 border-t-brand-600 rounded-full animate-spin`}
        aria-hidden="true"
      />
      <span className="sr-only">{text}</span>
    </div>
  );
};
