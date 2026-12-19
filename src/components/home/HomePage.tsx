import React, { useState } from 'react';
import {
  Sparkles,
  Gamepad2,
  Wrench,
  ShieldCheck,
  Flame,
  SearchX,
  LayoutGrid,
  Sparkle,
  GraduationCap,
  TrendingUp,
  FolderTree,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { AppItem } from '../../types';
import { HeroBanner } from './HeroBanner';
import { CategoryPills } from './CategoryPills';
import { PlatformCommissionBanner } from './PlatformCommissionBanner';
import { AppSectionRow } from './AppSectionRow';
import { AppCard } from '../catalog/AppCard';
import { CatalogFilterBar } from '../catalog/CatalogFilterBar';
import { CategoryManagementModal } from '../admin/CategoryManagementModal';
import { AdminCuratorModal } from '../admin/AdminCuratorModal';
import { Button } from '../../design-system/Button';
import { UploadCloud, ShieldAlert } from 'lucide-react';

interface HomePageProps {
  onSelectApp: (app: AppItem) => void;
  onOpenCommission?: () => void;
  onOpenSubmitApp?: () => void;
}

const HomePageBase: React.FC<HomePageProps> = ({
  onSelectApp,
  onOpenCommission,
  onOpenSubmitApp,
}) => {
  const {
    apps,
    categories,
    selectedCategoryId,
    setSelectedCategoryId,
    searchQuery,
    selectedPricingFilter,
    minRatingFilter,
    minDownloadsFilter,
    sortBy,
    filteredApps,
    searchResultMeta,
    resetCatalogFilters,
    developers,
  } = useDatabase();

  const { isAdmin } = useAuth();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [catalogTab, setCatalogTab] = useState<string>('editorial');
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [isAdminCuratorOpen, setIsAdminCuratorOpen] = useState(false);

  // Determine if user has actively engaged any filter or search
  const isFiltering =
    selectedCategoryId !== 'cat-all' ||
    searchQuery.trim() !== '' ||
    selectedPricingFilter !== 'all' ||
    minRatingFilter > 0 ||
    minDownloadsFilter > 0 ||
    sortBy !== 'relevance';

  // Editorial shelfs - strictly only published apps
  const publishedApps = apps.filter((a) => a.status === 'published');
  const isBoosted = (a: typeof publishedApps[number]) => !!a.sponsoredUntil && new Date(a.sponsoredUntil) > new Date();
  // Jogo principal da loja: o Pregos 3D abre o destaque da home ("Hoje").
  const isMainGame = (a: typeof publishedApps[number]) => a.slug === 'pregos-3d';
  const featuredApps = publishedApps
    .filter((a) => a.featured || isBoosted(a) || isMainGame(a))
    .sort((a, b) => Number(isMainGame(b)) - Number(isMainGame(a)) || Number(isBoosted(b)) - Number(isBoosted(a)));
  const topGames = publishedApps
    .filter((a) => a.categoryId === 'cat-games' || a.type === 'game')
    .sort((a, b) => Number(isMainGame(b)) - Number(isMainGame(a)));
  const educationApps = publishedApps.filter((a) => a.categoryId === 'cat-education');
  const financeApps = publishedApps.filter((a) => a.categoryId === 'cat-finance');
  const topTools = publishedApps.filter((a) => a.categoryId === 'cat-tools' || a.categoryId === 'cat-productivity');

  return (
    <div className="space-y-6 pb-14">
      {/* Category Pills System */}
      <div className="space-y-2">
        <CategoryPills
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={(id) => {
            setSelectedCategoryId(id);
            if (id !== 'cat-all') {
              setCatalogTab('catalog');
            }
          }}
        />
      </div>

      {/* Catalog Search, Pricing Filters, Sorting Bar & Engine Notice */}
      <CatalogFilterBar
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        onOpenCategoryManager={() => setIsCategoryManagerOpen(true)}
      />

      {/* When filtering or browsing full catalog, show rich App Cards list/grid */}
      {isFiltering || catalogTab === 'catalog' ? (
        <section className="space-y-4 pt-1">
          {/* Header summary of active search / category */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  {searchQuery.trim()
                    ? `Resultados para "${searchQuery}"`
                    : selectedCategoryId !== 'cat-all'
                    ? categories.find((c) => c.id === selectedCategoryId)?.name || 'Catálogo de Apps'
                    : 'Catálogo Completo de Aplicativos'}
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold font-mono">
                  {filteredApps.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Exibindo resultados filtrados por relevância, categoria, desenvolvedor e tags
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Toggle to go back to editorial view if not searching */}
              {!searchQuery.trim() && selectedCategoryId === 'cat-all' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCatalogTab('editorial')}
                  className="text-xs"
                >
                  Ver Destaques
                </Button>
              )}

              {isFiltering && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetCatalogFilters}
                  className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold"
                >
                  Limpar Todos os Filtros
                </Button>
              )}
            </div>
          </div>

          {/* Empty State */}
          {filteredApps.length === 0 ? (
            <div className="bg-white dark:bg-slate-900/80 rounded-3xl p-8 sm:p-12 border border-slate-200/90 dark:border-slate-800 text-center space-y-4 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 mx-auto flex items-center justify-center">
                <SearchX className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Nenhum aplicativo encontrado
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Não encontramos nenhum app correspondente aos filtros atuais. Tente buscar por outros
                  termos, remover os filtros de preço ou explorar outra categoria.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={resetCatalogFilters}
                className="text-xs font-bold"
              >
                Limpar Filtros e Ver Catálogo Completo
              </Button>
            </div>
          ) : (
            /* Results Cards Layout */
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
        </section>
      ) : (
        /* Default Editorial Curated View */
        <>
          {/* View Tab Selector: Editorial vs Full Catalog */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => setCatalogTab('editorial')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  catalogTab === 'editorial'
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Destaques Editoriais</span>
              </button>

              <button
                onClick={() => setCatalogTab('catalog')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  catalogTab === 'catalog'
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Explorar Todos ({apps.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  if (onOpenSubmitApp) {
                    onOpenSubmitApp();
                  } else {
                    window.dispatchEvent(new CustomEvent('open_submit_app'));
                  }
                }}
                leftIcon={<UploadCloud className="w-3.5 h-3.5" />}
                className="text-xs"
              >
                Enviar App/Jogo
              </Button>

              {isAdmin && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsAdminCuratorOpen(true)}
                    leftIcon={<ShieldAlert className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />}
                    className="text-xs border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300"
                  >
                    Curadoria & Moderação
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCategoryManagerOpen(true)}
                    leftIcon={<FolderTree className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                    className="text-xs"
                  >
                    Categorias
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Featured Hero Banner */}
          <HeroBanner apps={featuredApps} onSelectApp={onSelectApp} />

          {/* 80/20 Creator Commission Transparency Callout */}
          <PlatformCommissionBanner />

          {/* Top Games Shelf */}
          {topGames.length > 0 && (
            <AppSectionRow
              title="Jogos em Alta"
              subtitle="Títulos indie e arcades imersivos com suporte offline"
              apps={topGames}
              showRank={true}
              onSelectApp={onSelectApp}
            />
          )}

          {/* Educação & Aprendizado Shelf */}
          {educationApps.length > 0 && (
            <AppSectionRow
              title="Educação & Aprendizado"
              subtitle="Treinamento com IA, matemática interativa e idiomas com voz"
              apps={educationApps}
              onSelectApp={onSelectApp}
            />
          )}

          {/* Finanças Pessoais & Cripto Shelf */}
          {financeApps.length > 0 && (
            <AppSectionRow
              title="Finanças & Orçamento Inteligente"
              subtitle="Acompanhamento Pix, planejamento financeiro e cotações"
              apps={financeApps}
              onSelectApp={onSelectApp}
            />
          )}

          {/* Tools & Productivity Shelf */}
          {topTools.length > 0 && (
            <AppSectionRow
              title="Ferramentas Digitais & Produtividade"
              subtitle="Utilitários leves PWA para acelerar seu fluxo criativo"
              apps={topTools}
              onSelectApp={onSelectApp}
            />
          )}

          {/* Verified Indie Creators Shelf */}
          <section className="space-y-3 pt-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Estúdios & Criadores em Destaque
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comunidade ativa com divisão direta de 80% das receitas
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {developers
                .filter((dev, idx, arr) => arr.findIndex((d) => d.id === dev.id) === idx)
                .map((dev) => (
                <div
                  key={dev.id}
                  className="bg-white dark:bg-slate-900/80 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 flex items-start gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition shadow-xs dark:shadow-none"
                >
                  <img
                    src={dev.logoUrl}
                    alt={dev.companyName}
                    className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {dev.companyName}
                      </h4>
                      {dev.verified && (
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                      {dev.bio}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500 font-medium">
                      <span>{dev.appsCount} apps publicados</span>
                      <span>•</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        {Math.round(dev.commissionRateCreator * 100)}% Repasse
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Admin Category Management Modal */}
      <CategoryManagementModal
        isOpen={isCategoryManagerOpen}
        onClose={() => setIsCategoryManagerOpen(false)}
      />

      {/* Admin Curator Modal */}
      {isAdmin && (
        <AdminCuratorModal
          isOpen={isAdminCuratorOpen}
          onClose={() => setIsAdminCuratorOpen(false)}
        />
      )}
    </div>
  );
};

export const HomePage = React.memo(HomePageBase);
