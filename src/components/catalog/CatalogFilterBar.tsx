import React from 'react';
import {
  Search,
  X,
  SlidersHorizontal,
  ArrowUpDown,
  Star,
  Download,
  LayoutGrid,
  List,
  Database,
  Tag,
  FolderTree,
} from 'lucide-react';
import { SortOption, PricingFilterOption } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../design-system/Button';

interface CatalogFilterBarProps {
  viewMode: 'grid' | 'list';
  onChangeViewMode: (mode: 'grid' | 'list') => void;
  onOpenCategoryManager?: () => void;
}

export const CatalogFilterBar: React.FC<CatalogFilterBarProps> = ({
  viewMode,
  onChangeViewMode,
  onOpenCategoryManager,
}) => {
  const {
    searchQuery,
    setSearchQuery,
    selectedPricingFilter,
    setSelectedPricingFilter,
    minRatingFilter,
    setMinRatingFilter,
    minDownloadsFilter,
    setMinDownloadsFilter,
    sortBy,
    setSortBy,
    searchResultMeta,
    resetCatalogFilters,
    selectedCategoryId,
  } = useDatabase();

  const { isAdmin } = useAuth();

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedPricingFilter !== 'all' ||
    minRatingFilter > 0 ||
    minDownloadsFilter > 0 ||
    sortBy !== 'relevance' ||
    selectedCategoryId !== 'cat-all';

  return (
    <div className="space-y-3">
      {/* Search Input Bar */}
      <div className="relative flex items-center">
        <div className="absolute left-3.5 text-slate-400 dark:text-slate-500 pointer-events-none">
          <Search className="w-4 h-4" />
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar apps por nome, categoria, desenvolvedor ou #tags..."
          className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-400 transition shadow-xs"
        />

        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Limpar busca"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Engine Transparency Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1">
        <div className="flex items-center gap-1.5 font-mono">
          <Database className="w-3.5 h-3.5 text-indigo-500" />
          <span>Busca direta no Banco de Dados ({searchResultMeta.processingTimeMs}ms)</span>
          <span className="hidden sm:inline text-slate-400 dark:text-slate-600">•</span>
          <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
            Pronta para Algolia / Elasticsearch
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && onOpenCategoryManager && (
            <button
              onClick={onOpenCategoryManager}
              className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>Gerenciar Categorias</span>
            </button>
          )}

          {hasActiveFilters && (
            <button
              onClick={resetCatalogFilters}
              className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold cursor-pointer"
            >
              Limpar Filtros
            </button>
          )}
        </div>
      </div>

      {/* Filter Chips & Sorting Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        {/* Pricing Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider hidden sm:inline mr-1">
            Preço:
          </span>

          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'free', label: 'Gratuitos' },
              { id: 'paid', label: 'Pagos' },
              { id: 'subscription', label: 'Assinaturas' },
            ] as { id: PricingFilterOption; label: string }[]
          ).map((item) => {
            const isSelected = selectedPricingFilter === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedPricingFilter(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                    : 'bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {/* Quick Quality Toggles */}
          <button
            onClick={() => setMinRatingFilter(minRatingFilter === 4.5 ? 0 : 4.5)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              minRatingFilter >= 4.5
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`w-3 h-3 ${minRatingFilter >= 4.5 ? 'fill-white' : 'fill-amber-400 text-amber-500'}`} />
            <span>4.5+ ★</span>
          </button>

          <button
            onClick={() => setMinDownloadsFilter(minDownloadsFilter === 10000 ? 0 : 10000)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              minDownloadsFilter >= 10000
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Download className="w-3 h-3" />
            <span>+10k Downloads</span>
          </button>
        </div>

        {/* Sort Dropdown & View Mode Switcher */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="relevance">Relevância</option>
              <option value="popularity">Mais Baixados</option>
              <option value="rating">Melhor Avaliados</option>
              <option value="recent">Mais Recentes</option>
              <option value="price_asc">Menor Preço</option>
              <option value="price_desc">Maior Preço</option>
            </select>
          </div>

          {/* Grid / List Switcher */}
          <div className="flex items-center p-1 bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-xl">
            <button
              onClick={() => onChangeViewMode('grid')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
              title="Visualização em Grade"
              aria-label="Grade"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => onChangeViewMode('list')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
              title="Visualização em Lista"
              aria-label="Lista"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
