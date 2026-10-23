import React from 'react';
import { Star, Download, Heart, ShieldCheck, Play, Gamepad2 } from 'lucide-react';
import { AppItem } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { Button } from '../../design-system/Button';

interface AppCardCompactProps {
  app: AppItem;
  rank?: number;
  onSelect: (app: AppItem) => void;
}

export const AppCardCompact: React.FC<AppCardCompactProps> = ({ app, rank, onSelect }) => {
  const { isFavorite, toggleFavorite } = useDatabase();
  const isFav = isFavorite(app.id);
  const isPlayableGame = app.isPlayable || app.id === 'app-real-mente-agil-quiz';

  const formattedDownloads =
    app.downloadsCount >= 1000
      ? `${(app.downloadsCount / 1000).toFixed(1)}k`
      : app.downloadsCount.toString();

  return (
    <div
      onClick={() => onSelect(app)}
      className="group relative flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900/70 hover:bg-slate-50/90 dark:hover:bg-slate-850/90 border border-slate-200/90 hover:border-slate-300 dark:border-slate-800/80 dark:hover:border-slate-700 transition-all duration-150 cursor-pointer shadow-xs dark:shadow-none"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {rank !== undefined && (
          <span className="w-5 text-center font-extrabold text-sm text-slate-400 dark:text-slate-500 font-mono shrink-0">
            {rank}
          </span>
        )}

        <img
          src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
          alt={app.title}
          className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700/60 shadow-xs shrink-0 group-hover:scale-105 transition-transform"
        />

        <div className="min-w-0 flex-1 pr-2">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
            {app.title}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{app.tagline}</p>

          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-900/50">
              {app.categoryName}
            </span>

            <div className="flex items-center gap-0.5 text-amber-500 dark:text-amber-400 text-xs font-semibold">
              <Star className="w-3 h-3 fill-amber-400" />
              <span>{app.rating.toFixed(1)}</span>
            </div>

            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.2 rounded">
              <Download className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
              <span>{formattedDownloads} downloads</span>
            </div>

            <span className="text-[10px] text-slate-400 dark:text-slate-500">{app.sizeMb} MB</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => toggleFavorite(app.id)}
          className={`p-2 rounded-full transition-colors cursor-pointer ${
            isFav
              ? 'text-rose-500 hover:text-rose-600'
              : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
          }`}
          aria-label="Favoritar"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>

        <Button
          variant={isPlayableGame ? 'primary' : app.price === 0 ? 'secondary' : 'primary'}
          size="sm"
          onClick={() => {
            if (isPlayableGame) {
              window.dispatchEvent(new CustomEvent('open_quiz_game'));
            } else {
              onSelect(app);
            }
          }}
          leftIcon={isPlayableGame ? <Play className="w-3 h-3 fill-current" /> : undefined}
          className={`text-xs font-bold px-3 min-w-[72px] ${
            isPlayableGame
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-xs'
              : ''
          }`}
        >
          {isPlayableGame ? 'Jogar' : app.price === 0 ? 'Grátis' : `R$ ${app.price.toFixed(2)}`}
        </Button>
      </div>
    </div>
  );
};
