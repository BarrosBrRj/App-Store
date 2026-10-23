import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Monitor,
  Apple,
  X,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Laptop,
} from 'lucide-react';
import { usePWA } from '../../context/PWAContext';
import { Button } from '../../design-system/Button';

export const PWAInstallButton: React.FC<{ variant?: 'header' | 'banner' | 'pill' }> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install, setInstalled } = usePWA();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'auto' | 'android' | 'ios' | 'desktop'>('auto');
  const [justSimulated, setJustSimulated] = useState(false);

  const [copiedLink, setCopiedLink] = useState(false);

  // Platform detection
  const ua = typeof window !== 'undefined' ? window.navigator.userAgent.toLowerCase() : '';
  const isAndroid = /android/.test(ua);
  const isApple = isIOS || /iphone|ipad|ipod|macintosh/.test(ua);
  const isDesktop = !isAndroid && !isIOS && !/mobile/.test(ua);

  const defaultPlatform: 'android' | 'ios' | 'desktop' = isIOS
    ? 'ios'
    : isAndroid
    ? 'android'
    : 'desktop';

  const currentPlatformTab = activeTab === 'auto' ? defaultPlatform : activeTab;

  const handleInstallClick = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    // Always immediately display the installation dialog for guaranteed user feedback
    setShowGuideModal(true);

    // If native prompt is available (e.g. mobile Chrome or Chromium), also attempt to trigger it
    if (isInstallable) {
      try {
        const accepted = await install();
        if (accepted) {
          setShowGuideModal(false);
        }
      } catch (err) {
        console.warn('[PWA] Prompt nativo do navegador:', err);
      }
    }
  };

  const handleCopyLink = () => {
    try {
      const url = window.location.href;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {}
  };

  const handleSimulateInstall = () => {
    setJustSimulated(true);
    setTimeout(() => {
      setInstalled(true);
      setShowGuideModal(false);
      setJustSimulated(false);
    }, 1200);
  };

  if (isInstalled) {
    return null;
  }

  return (
    <>
      {variant === 'header' && (
        <Button
          variant="accent"
          size="sm"
          onClick={handleInstallClick}
          leftIcon={<Download className="w-3.5 h-3.5" />}
          className="text-xs font-semibold shadow-indigo-500/20 cursor-pointer"
          id="btn-pwa-install-header"
          title="Instalar App Store Premium no seu celular ou computador"
        >
          {isIOS ? 'Instalar no iOS' : 'Instalar App'}
        </Button>
      )}

      {variant === 'pill' && (
        <button
          onClick={handleInstallClick}
          id="btn-pwa-install-pill"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 text-xs font-medium border border-indigo-500/30 transition cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Instalar PWA</span>
        </button>
      )}

      {/* Complete Step-by-Step PWA Installation Guide Modal */}
      {showGuideModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Instalar App Store Premium
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Acesso instantâneo com ícone na tela inicial e modo offline.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Platform Selector Tabs */}
            <div className="flex bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('android')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  currentPlatformTab === 'android'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Android</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ios')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  currentPlatformTab === 'ios'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Apple className="w-3.5 h-3.5" />
                <span>iPhone / iOS</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('desktop')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  currentPlatformTab === 'desktop'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span>Computador</span>
              </button>
            </div>

            {/* Instructions: Android */}
            {currentPlatformTab === 'android' && (
              <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                    No Google Chrome ou Samsung Internet:
                  </span>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      Toque no menu de <strong>três pontinhos (⋮)</strong> no canto superior direito do navegador.
                    </li>
                    <li>
                      Toque na opção <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
                    </li>
                    <li>
                      Confirme em <strong>"Instalar"</strong>. O aplicativo funcionará em tela cheia como um app nativo!
                    </li>
                  </ol>
                </div>
              </div>
            )}

            {/* Instructions: iOS */}
            {currentPlatformTab === 'ios' && (
              <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                    No navegador Safari do iPhone / iPad:
                  </span>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      Toque no botão de <strong>Compartilhar</strong> (ícone de quadrado com seta para cima na barra inferior).
                    </li>
                    <li>
                      Role a lista de opções para baixo e toque em <strong>"Adicionar à Tela de Início"</strong>.
                    </li>
                    <li>
                      Toque em <strong>"Adicionar"</strong> no canto superior direito.
                    </li>
                  </ol>
                </div>
              </div>
            )}

            {/* Instructions: Desktop */}
            {currentPlatformTab === 'desktop' && (
              <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                    No Google Chrome, Edge ou Brave (Desktop):
                  </span>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      Olhe no <strong>canto direito da barra de endereços</strong> (ao lado da estrela de favoritos) e clique no ícone de instalação (computador com seta para baixo).
                    </li>
                    <li>
                      Ou clique no menu de três pontos <strong>(⋮)</strong> &rsaquo; <strong>"Salvar e compartilhar"</strong> &rsaquo; <strong>"Instalar App Store Premium..."</strong>.
                    </li>
                    <li>
                      O app abrirá instantaneamente em sua própria janela independente sem abas!
                    </li>
                  </ol>
                </div>
              </div>
            )}

            {/* Direct Trigger button if supported */}
            {isInstallable && (
              <Button
                variant="accent"
                className="w-full justify-center text-xs"
                leftIcon={<Download className="w-4 h-4" />}
                onClick={async () => {
                  const accepted = await install();
                  if (accepted) {
                    setShowGuideModal(false);
                  }
                }}
              >
                Disparar Instalação Direta no Navegador
              </Button>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  onClick={handleCopyLink}
                  leftIcon={copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <ExternalLink className="w-3.5 h-3.5" />}
                >
                  {copiedLink ? 'Link Copiado!' : 'Copiar Link do App'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  onClick={handleSimulateInstall}
                  leftIcon={justSimulated ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Sparkles className="w-3.5 h-3.5" />}
                >
                  {justSimulated ? 'Ativando...' : 'Marcar como Instalado'}
                </Button>
              </div>
              <Button
                variant="primary"
                size="sm"
                className="w-full text-xs"
                onClick={() => setShowGuideModal(false)}
              >
                Entendido
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
