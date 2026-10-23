import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppItem } from '../../types';
import { AppCardCompact } from './AppCardCompact';

interface AppSectionRowProps {
  title: string;
  subtitle?: string;
  apps: AppItem[];
  showRank?: boolean;
  onSelectApp: (app: AppItem) => void;
  onViewAll?: () => void;
}

export const AppSectionRow: React.FC<AppSectionRowProps> = ({
  title,
  subtitle,
  apps,
  showRank = false,
  onSelectApp,
  onViewAll,
}) => {
  if (apps.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>

        {onViewAll && (
          <button
            onClick={onViewAll}
            className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition cursor-pointer"
          >
            Ver mais
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {apps.map((app, idx) => (
          <AppCardCompact
            key={app.id}
            app={app}
            rank={showRank ? idx + 1 : undefined}
            onSelect={onSelectApp}
          />
        ))}
      </div>
    </section>
  );
};
