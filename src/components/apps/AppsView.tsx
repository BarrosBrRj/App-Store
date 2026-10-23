import React, { useState, useMemo } from 'react';
import {
  LayoutGrid,
  Sparkles,
  Search,
  List,
  SearchX,
  CheckCircle2,
  TrendingUp,
  GraduationCap,
  Wrench,
  Cpu,
  Layers,
  ShieldCheck,
  Percent,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { AppItem } from '../../types';
import { AppCard } from '../catalog/AppCard';
import { Button } from '../../design-system/Button';

interface AppsViewProps {
  onSelectApp: (app: AppItem) => void;
  onOpenCommission?: () => void;
}

const AppsViewBase: React.FC<AppsViewProps> = ({ onSelectApp, onOpenCommission }) => {
  const { apps, categories } = useDatabase();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppCategory, setSelectedAppCategory] = useState<string>('all');
  const [pricingFilter, setPricingFilter] = useState<'all' | 'free' | 'iap' | 'subscription'>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'rating' | 'downloads'>('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Strictly filter only non-game apps that are published
  const nonGameApps = useMemo(() => {
    return apps.filter(
      (app) => app.status === 'published' && app.type !== 'game' && app.categoryId !== 'cat-games'
    );
  }, [apps]);

  // Categories available for non-game apps
  const appCategories = useMemo(() => {
    return categories.filter((c) => c.id !== 'cat-games');
  }, [categories]);

  // Featured app spotlight
  const featuredApp = useMemo(() => {
    return (
      nonGameApps.find((a) => a.id === 'app-real-pet-ja') ||
      nonGameApps.find((a) => a.featured) ||
      nonGameApps[0]
    );
  }, [nonGameApps]);

  // Filtered apps based on search, category, pricing, sort
  const filteredApps = useMemo(() => {
    let result = [...nonGameApps];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.tagline.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.developerName.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Category filter
    if (selectedAppCategory !== 'all' && selectedAppCategory !== 'cat-all') {
      result = result.filter((a) => a.categoryId === selectedAppCategory);
    }

    // Pricing filter
    if (pricingFilter === 'free') {
      result = result.filter(
        (a) => a.monetizationModel === 'free_no_monetization' || (a.price === 0 && !a.hasInAppPurchases)
      );
    } else if (pricingFilter === 'iap') {
      result = result.filter((a) => a.hasInAppPurchases);
    } else if (pricingFilter === 'subscription') {
      result = result.filter((a) => a.hasSubscriptionOption || a.pricingType === 'subscription');
    }

    // Sorting
    if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'downloads') {
      result.sort((a, b) => b.downloadsCount - a.downloadsCount);
    }

    return result;
  }, [nonGameApps, searchQuery, selectedAppCategory, pricingFilter, sortBy]);

  return (
    <div className="space-y-6 pb-14 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Aplicativos
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-bold font-mono">
              {nonGameApps.length} {nonGameApps.length === 1 ? 'aplicativo' : 'aplicativos'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ferramentas, produtividade, finanças, educação e utilitários modernos sem intermediários.
          </p>
        </div>

        {/* View mode switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
            title="Visualização em Grade"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
            title="Visualização em Lista"
          >
            <List className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Featured App Spotlight Banner */}
      {featuredApp && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white p-5 sm:p-7 border border-indigo-500/20 shadow-xl">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4 max-w-xl">
              <img
                src={featuredApp.iconUrl}
                alt={featuredApp.title}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shadow-lg border border-white/10 shrink-0"
              />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-indigo-400" /> Destaque da Semana
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {featuredApp.categoryName}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-black tracking-tight">{featuredApp.title}</h2>
                <p className="text-xs text-indigo-200/90 line-clamp-2 leading-relaxed">
                  {featuredApp.tagline || featuredApp.description}
                </p>

                <div className="flex items-center gap-3 text-[11px] text-indigo-300/80 pt-1">
                  <span>★ {featuredApp.rating.toFixed(1)}</span>
                  <span>•</span>
                  <span>{featuredApp.downloadsCount.toLocaleString()} downloads</span>
                  <span>•</span>
                  <span className="text-emerald-400 font-semibold">
                    {featuredApp.price === 0 ? 'Gratuito' : `R$ ${featuredApp.price.toFixed(2)}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col gap-2 w-full sm:w-auto shrink-0">
              <Button
                variant="primary"
                size="md"
                onClick={() => onSelectApp(featuredApp)}
                className="flex-1 sm:flex-none justify-center font-bold"
              >
                Conhecer Aplicativo
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Category Pills for Apps */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none snap-x -mx-4 px-4 sm:mx-0 sm:px-0">
          <button
            onClick={() => setSelectedAppCategory('all')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer snap-start shrink-0 ${
              selectedAppCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850'
            }`}
          >
            Todas as Categorias ({nonGameApps.length})
          </button>

          {appCategories
            .filter((c) => c.id !== 'cat-all')
            .map((cat) => {
              const isSelected = selectedAppCategory === cat.id;
              const count = nonGameApps.filter((a) => a.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedAppCategory(cat.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer snap-start shrink-0 ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Filter and Search Bar for Apps */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por nome, desenvolvedor ou função..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs rounded-2xl pl-10 pr-8 py-2.5 border border-slate-200/90 dark:border-slate-800 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={pricingFilter}
              onChange={(e) => setPricingFilter(e.target.value as any)}
              className="bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs rounded-2xl px-3 py-2.5 border border-slate-200/90 dark:border-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
            >
              <option value="all">Preço: Todos</option>
              <option value="free">100% Gratuitos</option>
              <option value="iap">Com Compras Internas</option>
              <option value="subscription">Com Assinatura</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs rounded-2xl px-3 py-2.5 border border-slate-200/90 dark:border-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
            >
              <option value="relevance">Mais Relevantes</option>
              <option value="rating">Melhor Avaliados</option>
              <option value="downloads">Mais Populares</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
        <span>
          Mostrando {filteredApps.length} {filteredApps.length === 1 ? 'aplicativo' : 'aplicativos'}
        </span>
        {(searchQuery || selectedAppCategory !== 'all' || pricingFilter !== 'all' || sortBy !== 'relevance') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedAppCategory('all');
              setPricingFilter('all');
              setSortBy('relevance');
            }}
            className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            Limpar Todos os Filtros
          </button>
        )}
      </div>

      {/* App Cards Grid/List */}
      {filteredApps.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/80 rounded-3xl p-8 sm:p-12 border border-slate-200/90 dark:border-slate-800 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 mx-auto flex items-center justify-center">
            <SearchX className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Nenhum aplicativo encontrado
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Não encontramos nenhum aplicativo correspondente aos critérios selecionados. Tente ajustar os termos de busca ou mudar a categoria.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setSelectedAppCategory('all');
              setPricingFilter('all');
            }}
          >
            Ver Todos os Aplicativos
          </Button>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'
              : 'flex flex-col gap-2.5'
          }
        >
          {filteredApps.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              viewMode={viewMode}
              onSelect={onSelectApp}
            />
          ))}
        </div>
      )}

      {/* Creator Revenue Transparency Box (Informativo) */}
      <div className="bg-gradient-to-r from-indigo-50/70 to-emerald-50/70 dark:from-indigo-950/30 dark:to-emerald-950/30 rounded-3xl p-5 border border-indigo-200/60 dark:border-indigo-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Percent className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Publicação direta com repasse justo
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Na App Store Premium, criadores de software recebem até 80% das assinaturas e compras no app com total transparência.
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold shrink-0 shadow-xs">
          80% Criador / 20% Plataforma
        </div>
      </div>
    </div>
  );
};

export const AppsView = React.memo(AppsViewBase);
