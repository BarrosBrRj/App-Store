import React from 'react';
import { Star, Heart, ShieldCheck, Download, Sparkles, Play, Gamepad2 } from 'lucide-react';
import { AppItem } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { Button } from '../../design-system/Button';

interface AppCardProps {
  app: AppItem;
  viewMode?: 'grid' | 'list';
  onSelect: (app: AppItem) => void;
}

export const AppCard: React.FC<AppCardProps> = ({ app, viewMode = 'grid', onSelect }) => {
  const { isFavorite, toggleFavorite, isInLibrary } = useDatabase();
  const isFav = isFavorite(app.id);
  const inLibrary = isInLibrary(app.id);
  const isPlayableGame = app.isPlayable || app.id === 'app-real-mente-agil-quiz';

  const handleActionClick = () => {
    if (isPlayableGame) {
      window.dispatchEvent(new CustomEvent('open_quiz_game'));
    } else {
      onSelect(app);
    }
  };

  const formattedPrice =
    app.price === 0
      ? 'Grátis'
      : app.pricingType === 'subscription'
      ? `R$ ${app.price.toFixed(2)}/mês`
      : `R$ ${app.price.toFixed(2)}`;

  const formattedDownloads =
    app.downloadsCount >= 1000
      ? `${(app.downloadsCount / 1000).toFixed(1)}k`
      : app.downloadsCount.toString();

  if (viewMode === 'list') {
    return (
      <div
        onClick={() => onSelect(app)}
        className="group relative flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-850 border border-slate-200/90 hover:border-slate-300 dark:border-slate-800/90 dark:hover:border-slate-700 transition-all cursor-pointer shadow-xs dark:shadow-none"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="relative shrink-0">
            <img
              src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
              alt={app.title}
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200/80 dark:border-slate-700 shadow-xs group-hover:scale-102 transition-transform"
            />
            {app.featured && (
              <span className="absolute -top-1 -right-1 bg-amber-500 text-white p-0.5 rounded-full shadow-xs">
                <Sparkles className="w-3 h-3" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 pr-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {app.title}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span className="truncate">{app.developerName}</span>
              {app.developerVerified && (
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              )}
              <span>•</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                {app.categoryName}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 mt-1">
              {app.tagline}
            </p>

            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
              <div className="flex items-center gap-1 text-amber-500 font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                <span>{app.rating.toFixed(1)}</span>
                <span className="text-slate-400 dark:text-slate-500 font-normal">
                  ({app.reviewsCount})
                </span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-md">
                <Download className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                <span>{formattedDownloads} downloads</span>
              </div>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline">{app.sizeMb} MB</span>

              {/* Monetization / Status Pill in List */}
              {app.monetizationModel === 'free_with_iap' && (
                <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                  +Compras no App
                </span>
              )}
              {app.monetizationModel === 'free_no_monetization' && (
                <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                  100% Gratuito
                </span>
              )}
              {app.monetizationModel === 'free_with_subscription' && (
                <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60">
                  Assinatura Anunciante
                </span>
              )}
              {(app.status === 'draft' || app.monetizationStatus === 'draft_pending_pricing') && (
                <span className="text-[9px] font-medium px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                  Rascunho
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => toggleFavorite(app.id)}
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              isFav
                ? 'text-rose-500 hover:text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title={isFav ? 'Remover dos salvos' : 'Salvar app'}
            aria-label="Favoritar"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>

          <Button
            variant={isPlayableGame ? 'primary' : inLibrary ? 'outline' : app.price === 0 ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleActionClick}
            leftIcon={isPlayableGame ? <Play className="w-3.5 h-3.5 fill-current" /> : undefined}
            className={`text-xs font-bold px-3.5 min-w-[80px] ${
              isPlayableGame ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-xs' : ''
            }`}
          >
            {isPlayableGame ? 'Jogar' : inLibrary ? 'Abrir' : formattedPrice}
          </Button>
        </div>
      </div>
    );
  }

  // Standard Grid View Card (Responsive Bento/Card)
  return (
    <div
      onClick={() => onSelect(app)}
      className="group relative flex flex-col justify-between p-4 rounded-3xl bg-white dark:bg-slate-900/80 hover:bg-slate-50/90 dark:hover:bg-slate-850/90 border border-slate-200/90 hover:border-slate-300 dark:border-slate-800/90 dark:hover:border-slate-700 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md dark:shadow-none"
    >
      <div>
        {/* Top Bar: Icon, Developer & Favorite */}
        <div className="flex items-start justify-between gap-3">
          <div className="relative shrink-0">
            <img
              src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
              alt={app.title}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-slate-200/80 dark:border-slate-700/80 shadow-xs group-hover:scale-105 transition-transform"
            />
            {app.featured && (
              <span
                title="App em Destaque Editorial"
                className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white p-1 rounded-full shadow-xs"
              >
                <Sparkles className="w-3 h-3" />
              </span>
            )}
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => toggleFavorite(app.id)}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                isFav
                  ? 'text-rose-500 hover:text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                  : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={isFav ? 'Remover dos favoritos' : 'Favoritar app'}
              aria-label="Favoritar"
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Info Block */}
        <div className="mt-3">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {app.title}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span className="truncate max-w-[140px]">{app.developerName}</span>
            {app.developerVerified && (
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            )}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1.5 leading-relaxed min-h-[32px]">
            {app.tagline}
          </p>

          {/* Monetization & Draft Badges */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {/* Downloads count pill */}
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-1">
              <Download className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
              <span>{formattedDownloads} downloads</span>
            </span>

            {isPlayableGame && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gradient-to-r from-purple-100 to-indigo-100 dark:from-purple-950/80 dark:to-indigo-950/80 text-indigo-800 dark:text-indigo-200 border border-indigo-300/80 dark:border-indigo-700/80 flex items-center gap-1">
                <Gamepad2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                Jogável no App
              </span>
            )}
            {app.monetizationModel === 'free_with_iap' && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                +Compras no App
              </span>
            )}
            {app.monetizationModel === 'free_no_monetization' && !isPlayableGame && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                100% Gratuito
              </span>
            )}
            {app.monetizationModel === 'free_with_subscription' && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60">
                Opção de Assinatura
              </span>
            )}
            {(app.status === 'draft' || app.monetizationStatus === 'draft_pending_pricing') && (
              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                Rascunho
              </span>
            )}
          </div>

          {/* Tags preview */}
          {app.tags && app.tags.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2 flex-wrap overflow-hidden h-5">
              {app.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium truncate"
                >
                  #{tag}
                </span>
              ))}
              {app.tags.length > 2 && (
                <span className="text-[9px] text-slate-400">+{app.tags.length - 2}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer Meta & Action */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{app.rating.toFixed(1)}</span>
            </div>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <Download className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
              <span>{formattedDownloads}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              {app.categoryName}
            </span>
            <span className="text-slate-300 dark:text-slate-600 text-[10px]">•</span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              {formattedDownloads} downloads
            </span>
          </div>
        </div>

        <div onClick={(e) => e.stopPropagation()}>
          <Button
            variant={isPlayableGame ? 'primary' : inLibrary ? 'outline' : app.price === 0 ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleActionClick}
            leftIcon={isPlayableGame ? <Play className="w-3.5 h-3.5 fill-current" /> : undefined}
            className={`text-xs font-bold px-3.5 min-w-[78px] ${
              isPlayableGame ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-xs' : ''
            }`}
          >
            {isPlayableGame ? 'Jogar' : inLibrary ? 'Abrir' : formattedPrice}
          </Button>
        </div>
      </div>
    </div>
  );
};
