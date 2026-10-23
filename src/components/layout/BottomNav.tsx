import React from 'react';
import { Sparkles, Gamepad2, LayoutGrid, Heart, User, Package, Wallet } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';

interface BottomNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenAuth: () => void;
}

const BottomNavBase: React.FC<BottomNavProps> = ({ currentTab, onSelectTab }) => {
  const { setSelectedTypeFilter, favorites, library } = useDatabase();

  const handleTabClick = (tab: string) => {
    onSelectTab(tab);
    if (tab === 'hoje') setSelectedTypeFilter('all');
    if (tab === 'jogos') setSelectedTypeFilter('game');
    if (tab === 'apps') setSelectedTypeFilter('app');
  };

  const navItems = [
    { id: 'hoje', label: 'Hoje', icon: Sparkles },
    { id: 'jogos', label: 'Jogos', icon: Gamepad2 },
    { id: 'apps', label: 'Apps', icon: LayoutGrid },
    {
      id: 'carteira',
      label: 'Carteira',
      icon: Wallet,
    },
    {
      id: 'biblioteca',
      label: 'Biblioteca',
      icon: Package,
      badge: library.length > 0 ? library.length : undefined,
    },
    {
      id: 'perfil',
      label: 'Perfil',
      icon: User,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800/80 px-1 py-1.5 sm:hidden transition-colors">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isCarteira = item.id === 'carteira';
          const isActive =
            currentTab === item.id ||
            (item.id === 'salvos' && currentTab === 'favoritos') ||
            (isCarteira && currentTab === 'financeiro');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabClick(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer relative ${
                isActive
                  ? isCarteira
                    ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                    : 'text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-2 bg-indigo-600 text-white text-[9px] font-bold h-3.5 min-w-3.5 px-1 rounded-full flex items-center justify-center shadow-xs">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-tight mt-0.5">
                {item.label}
              </span>
              {isActive && (
                <div
                  className={`w-1 h-1 rounded-full ${
                    isCarteira
                      ? 'bg-emerald-600 dark:bg-emerald-500'
                      : 'bg-indigo-600 dark:bg-indigo-500'
                  } mt-0.5 animate-pulse`}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export const BottomNav = React.memo(BottomNavBase);

