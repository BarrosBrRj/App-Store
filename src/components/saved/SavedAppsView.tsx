import React, { useState, useMemo } from 'react';
import { Heart, Sparkles, Search, LogIn, Cloud, ExternalLink, ArrowRight } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { AppItem } from '../../types';
import { AppCard } from '../catalog/AppCard';
import { Button } from '../../design-system/Button';

interface SavedAppsViewProps {
  onSelectApp: (app: AppItem) => void;
  onExplore: () => void;
  onOpenAuth: () => void;
}

const SavedAppsViewBase: React.FC<SavedAppsViewProps> = ({
  onSelectApp,
  onExplore,
  onOpenAuth,
}) => {
  const { apps, isFavorite } = useDatabase();
  const { isAuthenticated, currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  // All apps currently marked as favorites
  const favoriteApps = useMemo(() => {
    return apps.filter((app) => isFavorite(app.id));
  }, [apps, isFavorite]);

  // Filtered by search if the user has favorites
  const filteredFavoriteApps = useMemo(() => {
    if (!searchQuery.trim()) return favoriteApps;
    const q = searchQuery.toLowerCase().trim();
    return favoriteApps.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.categoryName.toLowerCase().includes(q) ||
        a.developerName.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [favoriteApps, searchQuery]);

  return (
    <div className="space-y-6 pb-14 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-sm">
              <Heart className="w-4 h-4 fill-white" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Salvos & Lista de Desejos
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-400 font-bold font-mono">
              {favoriteApps.length} {favoriteApps.length === 1 ? 'item' : 'itens'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Seus aplicativos e jogos favoritos guardados para acesso rápido e atualizações.
          </p>
        </div>

        {favoriteApps.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onExplore}
            className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold"
          >
            Explorar Mais Apps
          </Button>
        )}
      </div>

      {/* Cloud Sync Status Alert for Guest vs Logged-In User */}
      {!isAuthenticated ? (
        <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Lista de favoritos salva localmente neste dispositivo
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                Conecte sua Conta Google para sincronizar seus favoritos na nuvem e nunca perdê-los.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenAuth}
            leftIcon={<LogIn className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />}
            className="text-xs shrink-0 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50"
          >
            Conectar Google
          </Button>
        </div>
      ) : (
        <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl px-4 py-2.5 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 shadow-xs">
          <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            Favoritos sincronizados com a nuvem na conta <strong>{currentUser?.email}</strong>
          </span>
        </div>
      )}

      {/* Search Bar for Favorites (if more than 2 favorites) */}
      {favoriteApps.length > 2 && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Filtrar em seus apps salvos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs rounded-2xl pl-10 pr-8 py-2 border border-slate-200/90 dark:border-slate-800 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 shadow-xs"
          />
        </div>
      )}

      {/* Empty State */}
      {favoriteApps.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/90 rounded-3xl p-8 sm:p-12 border border-slate-200/90 dark:border-slate-800 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-500 flex items-center justify-center mx-auto shadow-inner">
            <Heart className="w-7 h-7 fill-rose-500/20" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Sua lista de favoritos está vazia
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Navegue pelas abas <strong>Hoje</strong>, <strong>Jogos</strong> ou <strong>Apps</strong> e toque no ícone de coração para guardar o que você quer experimentar ou acompanhar.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button
              variant="primary"
              size="md"
              onClick={onExplore}
              leftIcon={<Sparkles className="w-4 h-4" />}
              className="font-bold"
            >
              Explorar Destaques de Hoje
            </Button>
          </div>
        </div>
      ) : filteredFavoriteApps.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/90 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nenhum app salvo corresponde à busca "{searchQuery}".
          </p>
          <button
            onClick={() => setSearchQuery('')}
            className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            Limpar busca
          </button>
        </div>
      ) : (
        /* Saved Apps Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredFavoriteApps.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              viewMode="grid"
              onSelect={onSelectApp}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const SavedAppsView = React.memo(SavedAppsViewBase);
