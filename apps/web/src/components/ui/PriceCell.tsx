import React from 'react';

export interface PriceCellProps {
  paise: number;
  strikeThrough?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Formats paise amounts as Indian Rupees (₹X.XX).
 * Prices are strictly stored in paise (integers) to prevent floating-point rounding errors.
 */
export const formatPaiseToRupees = (paise: number): string => {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
};

export const PriceCell: React.FC<PriceCellProps> = ({
  paise,
  strikeThrough = false,
  size = 'md',
  className = '',
}) => {
  const formatted = formatPaiseToRupees(paise);
  const rupees = Math.floor(paise / 100);
  const remainingPaise = paise % 100;
  const screenReaderText = `${rupees} rupees and ${remainingPaise} paise`;

  const sizeClasses = {
    sm: 'text-xs font-medium',
    md: 'text-sm font-semibold',
    lg: 'text-base font-bold',
    xl: 'text-xl sm:text-2xl font-bold',
  }[size];

  return (
    <span
      className={`inline-block font-mono ${
        strikeThrough ? 'line-through text-slate-400 font-normal' : 'text-slate-900'
      } ${sizeClasses} ${className}`}
      aria-label={screenReaderText}
    >
      {formatted}
    </span>
  );
};
