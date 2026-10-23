import React, { useState, useMemo } from 'react';
import {
  Gamepad2,
  Sparkles,
  Search,
  Filter,
  Trophy,
  Play,
  ArrowRight,
  SearchX,
  LayoutGrid,
  List,
  Flame,
  CheckCircle2,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { AppItem } from '../../types';
import { AppCard } from '../catalog/AppCard';
import { Button } from '../../design-system/Button';

interface GamesViewProps {
  onSelectApp: (app: AppItem) => void;
  onOpenCommission?: () => void;
}

type GameFilterGenre = 'all' | 'free' | 'iap' | 'quiz' | 'simulation' | 'sports';

const GamesViewBase: React.FC<GamesViewProps> = ({ onSelectApp, onOpenCommission }) => {
  const { apps } = useDatabase();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<GameFilterGenre>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'rating' | 'downloads'>('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Strictly filter only games that are published
  const allGames = useMemo(() => {
    return apps.filter(
      (app) => app.status === 'published' && (app.type === 'game' || app.categoryId === 'cat-games')
    );
  }, [apps]);

  // Featured game for the hero showcase (e.g. Mente Ágil Quiz or ReallityLife)
  const featuredGame = useMemo(() => {
    return (
      allGames.find((g) => g.id === 'app-real-mente-agil-quiz') ||
      allGames.find((g) => g.featured) ||
      allGames[0]
    );
  }, [allGames]);

  // Filtered games based on search, genre, and sort
  const filteredGames = useMemo(() => {
    let result = [...allGames];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Genre filter
    if (selectedGenre === 'free') {
      result = result.filter((g) => g.monetizationModel === 'free_no_monetization' || g.price === 0);
    } else if (selectedGenre === 'iap') {
      result = result.filter((g) => g.hasInAppPurchases);
    } else if (selectedGenre === 'quiz') {
      result = result.filter(
        (g) =>
          g.tags.some((t) => t.toLowerCase().includes('quiz')) ||
          g.title.toLowerCase().includes('quiz')
      );
    } else if (selectedGenre === 'simulation') {
      result = result.filter(
        (g) =>
          g.tags.some((t) => t.toLowerCase().includes('simula')) ||
          g.title.toLowerCase().includes('life')
      );
    } else if (selectedGenre === 'sports') {
      result = result.filter(
        (g) =>
          g.tags.some((t) => t.toLowerCase().includes('esporte') || t.toLowerCase().includes('futebol')) ||
          g.title.toLowerCase().includes('bolão')
      );
    }

    // Sorting
    if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'downloads') {
      result.sort((a, b) => b.downloadsCount - a.downloadsCount);
    }

    return result;
  }, [allGames, searchQuery, selectedGenre, sortBy]);

  const handlePlayQuiz = () => {
    window.dispatchEvent(new CustomEvent('open_quiz_game'));
  };

  return (
    <div className="space-y-6 pb-14 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Jogos
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-bold font-mono">
              {allGames.length} {allGames.length === 1 ? 'título' : 'títulos'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Arcades leves, simuladores e jogos originais jogáveis direto no seu navegador ou app PWA.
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

      {/* Featured Game Hero Spotlight */}
      {featuredGame && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 text-white p-5 sm:p-7 border border-indigo-500/20 shadow-xl">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4 max-w-xl">
              <img
                src={featuredGame.iconUrl}
                alt={featuredGame.title}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shadow-lg border border-white/10 shrink-0"
              />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <Flame className="w-3 h-3 text-amber-400" /> Jogo em Destaque
                  </span>
                  {featuredGame.isPlayable && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Jogável no App
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-black tracking-tight">{featuredGame.title}</h2>
                <p className="text-xs text-indigo-200/90 line-clamp-2 leading-relaxed">
                  {featuredGame.tagline || featuredGame.description}
                </p>

                <div className="flex items-center gap-3 text-[11px] text-indigo-300/80 pt-1">
                  <span>★ {featuredGame.rating.toFixed(1)}</span>
                  <span>•</span>
                  <span>{featuredGame.downloadsCount.toLocaleString()} downloads</span>
                  <span>•</span>
                  <span className="text-emerald-400 font-semibold">
                    {featuredGame.price === 0 ? '100% Grátis' : `R$ ${featuredGame.price.toFixed(2)}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col gap-2 w-full sm:w-auto shrink-0">
              {featuredGame.isPlayable || featuredGame.id === 'app-real-mente-agil-quiz' ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handlePlayQuiz}
                  leftIcon={<Play className="w-4 h-4 fill-white" />}
                  className="flex-1 sm:flex-none justify-center bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold shadow-lg shadow-amber-500/20"
                >
                  Jogar Agora
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => onSelectApp(featuredGame)}
                  className="flex-1 sm:flex-none justify-center"
                >
                  Ver Detalhes
                </Button>
              )}

              <Button
                variant="outline"
                size="md"
                onClick={() => onSelectApp(featuredGame)}
                className="flex-1 sm:flex-none justify-center text-xs text-white border-white/20 hover:bg-white/10"
              >
                Ficha Técnica
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar for Games */}
      <div className="space-y-3">
        {/* Search input & Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar entre os jogos da loja..."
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
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs rounded-2xl px-3 py-2.5 border border-slate-200/90 dark:border-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
            >
              <option value="relevance">Mais Relevantes</option>
              <option value="rating">Melhor Avaliados</option>
              <option value="downloads">Mais Jogados</option>
            </select>
          </div>
        </div>

        {/* Subgenre Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none snap-x -mx-4 px-4 sm:mx-0 sm:px-0">
          {[
            { id: 'all', label: 'Todos os Jogos' },
            { id: 'free', label: '100% Gratuitos' },
            { id: 'quiz', label: 'Quiz & Cérebro' },
            { id: 'simulation', label: 'Simulação & Escolhas' },
            { id: 'sports', label: 'Esportes & Bolão' },
            { id: 'iap', label: 'Com Compras Internas' },
          ].map((pill) => {
            const isSelected = selectedGenre === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => setSelectedGenre(pill.id as GameFilterGenre)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer snap-start shrink-0 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
        <span>
          Mostrando {filteredGames.length} {filteredGames.length === 1 ? 'jogo' : 'jogos'}
        </span>
        {(searchQuery || selectedGenre !== 'all' || sortBy !== 'relevance') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedGenre('all');
              setSortBy('relevance');
            }}
            className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            Limpar Filtros
          </button>
        )}
      </div>

      {/* Games Cards Grid/List */}
      {filteredGames.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/80 rounded-3xl p-8 sm:p-12 border border-slate-200/90 dark:border-slate-800 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 mx-auto flex items-center justify-center">
            <SearchX className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Nenhum jogo encontrado
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Não encontramos nenhum jogo correspondente aos filtros selecionados. Tente mudar o termo de busca ou selecionar outro gênero.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setSelectedGenre('all');
            }}
          >
            Ver Todos os Jogos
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
          {filteredGames.map((game) => (
            <AppCard
              key={game.id}
              app={game}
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
            <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Desenvolve jogos indie ou web?
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Receba até 80% de todas as receitas e compras no app diretamente no Pix, sem taxas abusivas de 30%.
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold shrink-0 shadow-xs">
          80% Criador / 20% Plataforma
        </div>
      </div>
    </div>
  );
};

export const GamesView = React.memo(GamesViewBase);
