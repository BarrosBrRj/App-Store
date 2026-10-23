import React, { useState } from 'react';
import { Package, Play, Sparkles, Star, Download, ExternalLink, Cloud, LogIn, RotateCcw, Clock } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { AppItem } from '../../types';
import { Button } from '../../design-system/Button';
import { RefundRequestModal } from '../payment/RefundRequestModal';

interface UserLibraryViewProps {
  onSelectApp: (app: AppItem) => void;
  onExplore: () => void;
  onOpenAuth?: () => void;
}

const UserLibraryViewBase: React.FC<UserLibraryViewProps> = ({
  onSelectApp,
  onExplore,
  onOpenAuth,
}) => {
  const { apps, library, getRefundForApp } = useDatabase();
  const { isAuthenticated, currentUser } = useAuth();

  const [refundModalApp, setRefundModalApp] = useState<AppItem | null>(null);

  // Find corresponding app items from library entries
  const libraryApps = library
    .map((item) => {
      const app = apps.find((a) => a.id === item.appId);
      return app ? { app, item } : null;
    })
    .filter(Boolean) as { app: AppItem; item: { installedAt: string; version: string } }[];

  return (
    <section className="space-y-5 pb-14 animate-in fade-in duration-200">
      {/* View Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Package className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Minha Biblioteca
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-bold font-mono">
              {libraryApps.length} {libraryApps.length === 1 ? 'app' : 'apps'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Seus aplicativos instalados e adquiridos prontos para execução instantânea.
          </p>
        </div>

        {libraryApps.length > 0 && (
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

      {/* Cloud Sync Status Alert */}
      {!isAuthenticated ? (
        <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Biblioteca salva localmente neste navegador
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                Faça login para sincronizar seus apps adquiridos na nuvem e acessá-los em qualquer dispositivo.
              </p>
            </div>
          </div>
          {onOpenAuth && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenAuth}
              leftIcon={<LogIn className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />}
              className="text-xs shrink-0 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50"
            >
              Conectar Google
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/50 rounded-2xl px-4 py-2.5 flex items-center gap-2 text-xs text-indigo-900 dark:text-indigo-300 shadow-xs">
          <Cloud className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>
            Biblioteca sincronizada em tempo real com a conta <strong>{currentUser?.email}</strong>
          </span>
        </div>
      )}

      {libraryApps.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-3 mt-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
            <Package className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Sua biblioteca está vazia
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Instale aplicativos ou jogos da loja para que fiquem salvos em sua biblioteca e disponíveis em qualquer dispositivo.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={onExplore}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            Explorar Loja
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {libraryApps.map(({ app, item }) => (
            <div
              key={app.id}
              className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600/60 shadow-xs transition-all flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-center gap-3">
                <img
                  src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
                  alt={app.title}
                  className="w-13 h-13 rounded-xl object-cover shadow-xs border border-slate-100 dark:border-slate-800 shrink-0 cursor-pointer"
                  onClick={() => onSelectApp(app)}
                />
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onSelectApp(app)}>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {app.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {app.tagline}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 flex-wrap">
                    <span className="flex items-center gap-0.5 text-amber-500 font-medium">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {app.rating.toFixed(1)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                      <Download className="w-3 h-3 text-indigo-500" />
                      {app.downloadsCount >= 1000 ? `${(app.downloadsCount / 1000).toFixed(1)}k` : app.downloadsCount} downloads
                    </span>
                    <span>•</span>
                    <span>v{item.version || app.version}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400">
                    {new Date(item.installedAt).toLocaleDateString('pt-BR')}
                  </span>
                  {getRefundForApp(app.id) && (
                    <span
                      onClick={() => setRefundModalApp(app)}
                      className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold cursor-pointer border ${
                        getRefundForApp(app.id)?.status === 'solicitado'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300'
                          : getRefundForApp(app.id)?.status === 'em_analise'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-300'
                          : getRefundForApp(app.id)?.status === 'rejeitado'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-300'
                          : 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border-purple-300'
                      }`}
                      title="Clique para ver o status da solicitação"
                    >
                      Reembolso: {getRefundForApp(app.id)?.status.toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRefundModalApp(app)}
                    className="text-[11px] text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition flex items-center gap-0.5 p-1 cursor-pointer"
                    title="Solicitar reembolso deste aplicativo"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden sm:inline">Reembolso</span>
                  </button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectApp(app)}
                    className="text-xs py-1 px-2.5 h-auto"
                  >
                    Detalhes
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      if (app.isPlayable || app.id === 'app-real-mente-agil-quiz') {
                        window.dispatchEvent(new CustomEvent('open_quiz_game'));
                      } else if (app.pwaUrl && app.pwaUrl !== '#' && !app.pwaUrl.startsWith('#')) {
                        window.location.href = app.pwaUrl;
                      } else {
                        onSelectApp(app);
                      }
                    }}
                    leftIcon={<Play className="w-3 h-3 fill-current" />}
                    className="text-xs py-1 px-3 h-auto"
                  >
                    {app.isPlayable || app.id === 'app-real-mente-agil-quiz' ? 'Jogar' : 'Abrir'}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Solicitação de Reembolso */}
      <RefundRequestModal
        isOpen={!!refundModalApp}
        onClose={() => setRefundModalApp(null)}
        app={refundModalApp}
      />
    </section>
  );
};

export const UserLibraryView = React.memo(UserLibraryViewBase);
