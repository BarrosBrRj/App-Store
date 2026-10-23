import React from 'react';
import { Star } from 'lucide-react';

export interface RatingProps {
  score: number;
  max?: number;
  reviewsCount?: number;
  size?: 'sm' | 'md' | 'lg';
  showNumber?: boolean;
  className?: string;
}

export const Rating: React.FC<RatingProps> = ({
  score,
  max = 5,
  reviewsCount,
  size = 'sm',
  showNumber = true,
  className = '',
}) => {
  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base font-semibold',
  };

  return (
    <div className={`inline-flex items-center gap-1 text-amber-400 ${className}`}>
      <Star className={`${iconSizes[size]} fill-amber-400 stroke-amber-400`} />
      {showNumber && (
        <span className={`font-medium text-slate-200 ${textSizes[size]}`}>
          {score.toFixed(1)}
        </span>
      )}
      {reviewsCount !== undefined && (
        <span className="text-slate-400 text-xs">
          ({reviewsCount > 999 ? `${(reviewsCount / 1000).toFixed(1)}k` : reviewsCount})
        </span>
      )}
    </div>
  );
};
