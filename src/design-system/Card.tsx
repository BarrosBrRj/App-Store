import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  bordered?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  interactive = false,
  bordered = true,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`bg-white dark:bg-slate-900/80 rounded-2xl p-4 text-slate-900 dark:text-slate-100 backdrop-blur-sm transition-colors ${
        bordered ? 'border border-slate-200/80 dark:border-slate-800/80 shadow-xs dark:shadow-none' : ''
      } ${
        interactive
          ? 'transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/80 dark:hover:bg-slate-850 cursor-pointer active:scale-[0.99]'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
