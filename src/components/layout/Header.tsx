import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Percent,
  User,
  Sun,
  Moon,
  Sparkles,
  Gamepad2,
  LayoutGrid,
  Package,
  Heart,
  LogIn,
  Wallet,
  X,
  ShieldCheck,
  Star,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { useTheme } from '../../context/ThemeContext';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { AppStorePremiumLogo } from '../brand/AppStorePremiumLogo';
import { AppItem } from '../../types';

interface HeaderProps {
  onOpenAuth: () => void;
  onOpenCommission?: () => void;
  currentTab?: string;
  onSelectTab?: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAuth,
  currentTab = 'hoje',
  onSelectTab,
}) => {
  const { currentUser, isAuthenticated } = useAuth();
  const { searchQuery, setSearchQuery, platformConfig, library, favorites, setSelectedTypeFilter, apps } =
    useDatabase();
  const { toggleTheme, isDark } = useTheme();
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const creatorPercent = Math.round(platformConfig.defaultCommissionRateCreator * 100);
  const platformPercent = Math.round(platformConfig.defaultCommissionRatePlatform * 100);

  // Close search suggestions on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Quick live suggestions matching by title or developer
  const matchingApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 1) return [];
    return apps
      .filter((app) =>
        app.title.toLowerCase().includes(q) ||
        (app.developerName && app.developerName.toLowerCase().includes(q)) ||
        (app.categoryName && app.categoryName.toLowerCase().includes(q)) ||
        (app.tags && app.tags.some((t) => t.toLowerCase().includes(q)))
      )
      .slice(0, 5);
  }, [apps, searchQuery]);

  const handleSelectSuggestedApp = (app: AppItem) => {
    setIsSearchFocused(false);
    setShowMobileSearch(false);
    window.dispatchEvent(new CustomEvent('open_app_detail', { detail: app }));
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value && currentTab !== 'hoje' && currentTab !== 'jogos' && currentTab !== 'apps') {
      if (onSelectTab) onSelectTab('hoje');
    }
  };

  const handleNavClick = (tabId: string) => {
    if (onSelectTab) {
      onSelectTab(tabId);
      if (tabId === 'hoje') setSelectedTypeFilter('all');
      if (tabId === 'jogos') setSelectedTypeFilter('game');
      if (tabId === 'apps') setSelectedTypeFilter('app');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 py-2.5 transition-colors">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        {/* Brand & Logo */}
        <div
          onClick={() => handleNavClick('hoje')}
          className="shrink-0 cursor-pointer group"
          title="App Store Premium"
        >
          <AppStorePremiumLogo size="sm" showWordmark={true} />
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <button
            onClick={() => handleNavClick('hoje')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              currentTab === 'hoje'
                ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                : 'hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            Início
          </button>
          <button
            onClick={() => handleNavClick('jogos')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              currentTab === 'jogos'
                ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                : 'hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            Jogos
          </button>
          <button
            onClick={() => handleNavClick('apps')}
            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              currentTab === 'apps'
                ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                : 'hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            Aplicativos
          </button>
          <button
            onClick={() => handleNavClick('biblioteca')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              currentTab === 'biblioteca'
                ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                : 'hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Biblioteca</span>
            {library.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold">
                {library.length}
              </span>
            )}
          </button>
          <button
            onClick={() => handleNavClick('salvos')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              currentTab === 'salvos' || currentTab === 'favoritos'
                ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                : 'hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Salvos</span>
            {favorites.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-bold">
                {favorites.length}
              </span>
            )}
          </button>
          <button
            onClick={() => handleNavClick('carteira')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              currentTab === 'carteira' || currentTab === 'financeiro'
                ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 font-bold'
                : 'hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
            title="Carteira do Desenvolvedor (Saldo Disponível & Saques)"
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Carteira</span>
            <span className="text-[9px] px-1 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold">
              80/20
            </span>
          </button>
        </nav>

        {/* Search Bar (Desktop / Tablet) */}
        <div ref={searchContainerRef} className="hidden sm:flex flex-1 max-w-xs md:max-w-sm lg:max-w-md mx-2 relative">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por título ou desenvolvedor..."
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs rounded-full pl-9 pr-8 py-2 border border-slate-200 dark:border-slate-700/80 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition-all shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                title="Limpar busca"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Quick Search Dropdown / Autocomplete preview */}
          {isSearchFocused && matchingApps.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="p-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Resultados encontrados:</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-bold">{matchingApps.length} apps</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-72 overflow-y-auto">
                {matchingApps.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleSelectSuggestedApp(item)}
                    className="p-2.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition"
                  >
                    <img
                      src={item.iconUrl}
                      alt={item.title}
                      className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                          {item.categoryName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        <span>{item.developerName}</span>
                        {item.developerVerified && (
                          <ShieldCheck className="w-3 h-3 text-indigo-500 shrink-0" />
                        )}
                        <span>•</span>
                        <div className="flex items-center text-amber-500 font-medium">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline mr-0.5" />
                          <span>{item.rating.toFixed(1)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        {item.price === 0 ? 'Grátis' : `R$ ${item.price.toFixed(2).replace('.', ',')}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div
                onClick={() => {
                  setIsSearchFocused(false);
                  if (onSelectTab) onSelectTab('hoje');
                }}
                className="p-2 bg-slate-50 dark:bg-slate-800/40 text-center text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer border-t border-slate-100 dark:border-slate-800"
              >
                Ver catálogo completo com o filtro ativo →
              </div>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Mobile Search Toggle */}
          <button
            onClick={() => setShowMobileSearch(!showMobileSearch)}
            className="sm:hidden p-2 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition cursor-pointer"
            aria-label="Buscar"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Mobile Quick Wallet Button */}
          <button
            onClick={() => handleNavClick('carteira')}
            className={`md:hidden p-2 rounded-full border transition cursor-pointer ${
              currentTab === 'carteira' || currentTab === 'financeiro'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800'
            }`}
            title="Carteira do Desenvolvedor (Saldo & Saques)"
            aria-label="Carteira do Desenvolvedor"
          >
            <Wallet className="w-4 h-4" />
          </button>

          {/* Theme Toggle Button (Light/Dark) */}
          <button
            onClick={toggleTheme}
            id="theme-toggle-btn"
            title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/70 transition-all cursor-pointer shadow-xs"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform rotate-0 hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600 transition-transform -rotate-12 hover:rotate-0" />
            )}
          </button>

          {/* 80/20 Commission Model Badge (Clique para abrir Carteira) */}
          <button
            onClick={() => handleNavClick('carteira')}
            title="Modelo Sustentável: 80% repasse ao Desenvolvedor / 20% Plataforma - Clique para abrir a Carteira"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700/50 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold transition cursor-pointer"
          >
            <Wallet className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>
              {creatorPercent}/{platformPercent}
            </span>
            <span className="text-emerald-700 dark:text-emerald-400/80 font-normal">Carteira</span>
          </button>

          {/* In-App PWA Install */}
          <PWAInstallButton variant="header" />

          {/* User Account / Profile Button */}
          {isAuthenticated && currentUser ? (
            <button
              onClick={() => {
                if (onSelectTab) {
                  onSelectTab('perfil');
                } else {
                  onOpenAuth();
                }
              }}
              className="flex items-center gap-1.5 p-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-700/80 transition cursor-pointer pl-1 pr-2.5"
              title="Meu Perfil"
            >
              <img
                src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={currentUser.name}
                className="w-6 h-6 rounded-full object-cover border border-indigo-400/50"
              />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 hidden sm:inline max-w-[80px] truncate">
                {currentUser.name.split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search Input Drawer */}
      {showMobileSearch && (
        <div className="sm:hidden pt-2.5 pb-2 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              placeholder="Buscar por título ou desenvolvedor..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs rounded-xl pl-9 pr-8 py-2 border border-slate-300 dark:border-slate-700 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>
          {matchingApps.length > 0 && (
            <div className="mt-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg divide-y divide-slate-100 dark:divide-slate-800/80">
              {matchingApps.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectSuggestedApp(item)}
                  className="p-2.5 flex items-center gap-2.5 active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
                >
                  <img src={item.iconUrl} alt={item.title} className="w-8 h-8 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate block">
                      {item.title}
                    </span>
                    <span className="text-[10px] text-slate-500 truncate block">
                      {item.developerName} • {item.categoryName}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-600 shrink-0">
                    {item.price === 0 ? 'Grátis' : `R$ ${item.price.toFixed(2).replace('.', ',')}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
