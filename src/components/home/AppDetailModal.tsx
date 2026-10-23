import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Star,
  Download,
  Heart,
  ExternalLink,
  ShieldCheck,
  CheckCircle,
  Share2,
  Calendar,
  Layers,
  Sparkles,
  Info,
  DollarSign,
  MessageSquare,
  ShoppingBag,
  CreditCard,
  Edit3,
  Tag,
  AlertCircle,
  Play,
  Gamepad2,
  FlaskConical,
  PackageCheck,
  ArrowRight,
  X,
  Globe,
  Copy,
} from 'lucide-react';
import { AppItem, Review, InAppPurchaseItem } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { Rating } from '../../design-system/Rating';
import { Input } from '../../design-system/Input';
import { Textarea } from '../../design-system/Textarea';
import { EditAppModal } from '../catalog/EditAppModal';
import { ScreenshotGallery } from '../catalog/ScreenshotGallery';
import { PaymentModal } from '../payment/PaymentModal';
import { SubscriptionModal } from '../subscription/SubscriptionModal';
import { RefreshCw } from 'lucide-react';

interface AppDetailModalProps {
  app: AppItem | null;
  isOpen: boolean;
  onClose: () => void;
  onPlayQuiz?: () => void;
}

const AppDetailModalBase: React.FC<AppDetailModalProps> = ({ app, isOpen, onClose, onPlayQuiz }) => {
  const { isFavorite, toggleFavorite, addReview, getAppReviews, calculateSplit, recordInstall, apps, isInLibrary } =
    useDatabase();
  const { currentUser, isAdmin } = useAuth();

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [installedSuccess, setInstalledSuccess] = useState(false);
  const [installSuccessToast, setInstallSuccessToast] = useState(false);
  const [launchNotice, setLaunchNotice] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedAppUrl, setCopiedAppUrl] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [paymentCustomPrice, setPaymentCustomPrice] = useState<number | undefined>(undefined);
  const [selectedInAppItem, setSelectedInAppItem] = useState<InAppPurchaseItem | null>(null);

  const [purchasedItemIds, setPurchasedItemIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem('appstore_purchased_inapp_items') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handler = () => {
      try {
        const current = JSON.parse(localStorage.getItem('appstore_purchased_inapp_items') || '[]');
        setPurchasedItemIds(current);
      } catch {}
    };
    window.addEventListener('appstore-inapp-purchased', handler);
    return () => window.removeEventListener('appstore-inapp-purchased', handler);
  }, []);

  // Keep up-to-date with current database state for this app
  const activeApp = apps.find((a) => a.id === app?.id) || app;

  const itemsToRender: InAppPurchaseItem[] = useMemo(() => {
    if (!activeApp) return [];
    if (activeApp.inAppPurchaseItems && activeApp.inAppPurchaseItems.length > 0) {
      return activeApp.inAppPurchaseItems;
    }
    // Específico para Meu Bebê se vier sem items
    if (activeApp.id === 'app-real-meu-bebe' || activeApp.slug === 'meu-bebe') {
      return [
        {
          id: 'meu-bebe-iap-reports',
          name: 'Relatórios Pediátricos Avançados',
          description: 'Curvas de crescimento padrão OMS, gráficos de percentil de peso/altura, histórico de vacinas e exportação em PDF para o médico.',
          price: 1.00,
          originalPrice: 19.90,
          badge: 'Mais Pedido',
          isPopular: true,
        },
        {
          id: 'meu-bebe-iap-sounds',
          name: 'Sons Relaxantes & Ruído Branco',
          description: 'Mais de 30 faixas contínuas de ruído branco, batimentos cardíacos, chuva suave e canções de ninar com temporizador inteligente.',
          price: 1.00,
          originalPrice: 14.90,
          badge: 'Destaque',
        },
        {
          id: 'meu-bebe-iap-pro',
          name: 'Pacote Família Meu Bebê Pro',
          description: 'Acesso vitalício completo: todos os relatórios pediátricos, sons ilimitados e sincronização em tempo real entre celulares da família.',
          price: 1.00,
          originalPrice: 29.90,
          badge: 'Completo',
        },
      ];
    }
    if (activeApp.hasInAppPurchases || activeApp.monetizationModel === 'free_with_iap') {
      const detail = activeApp.inAppPurchasesDetails || 'Itens opcionais e pacotes no app';
      const clean = detail.replace(/^Compras no App:\s*/i, '').replace(/\(Rascunho.*?\)/i, '').trim();
      return [
        {
          id: `${activeApp.id}-iap-item-1`,
          name: clean.split(/e\s|,\s/)[0] || 'Pacote de Recursos Premium',
          description: `Acesso e desbloqueio imediato para ${activeApp.title}.`,
          price: 1.00,
          originalPrice: 14.90,
          badge: 'Popular',
          isPopular: true,
        },
        {
          id: `${activeApp.id}-iap-item-2`,
          name: clean.split(/e\s|,\s/)[1] || 'Acesso Vitalício Completo',
          description: 'Desbloqueia todos os itens adicionais sem cobranças recorrentes.',
          price: 1.00,
          originalPrice: 24.90,
          badge: 'Vitalício',
        },
      ];
    }
    return [];
  }, [activeApp]);

  if (!activeApp) return null;
  const currentApp = activeApp;

  const reviews = getAppReviews(currentApp.id);
  const isFav = isFavorite(currentApp.id);
  const split = calculateSplit(currentApp.price);

  const handleBuyInAppItem = (item: InAppPurchaseItem) => {
    setSelectedInAppItem(item);
    setPaymentCustomPrice(item.price || 1.00);
    setShowPaymentModal(true);
  };

  const handleInstall = () => {
    recordInstall(app.id);
    setInstalledSuccess(true);
    setInstallSuccessToast(true);
    setTimeout(() => {
      setInstalledSuccess(false);
    }, 3000);
    setTimeout(() => {
      setInstallSuccessToast(false);
    }, 5000);
  };

  const isInstalled = isInLibrary(app.id);
  const targetAppUrl = (currentApp.appUrl || currentApp.pwaUrl || '').trim();

  const handleCopyAppUrl = (urlToCopy: string) => {
    if (!urlToCopy) return;
    try {
      navigator.clipboard.writeText(urlToCopy);
      setCopiedAppUrl(true);
      setTimeout(() => setCopiedAppUrl(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleActionClick = () => {
    // If it's a playable in-app game or quiz
    if (app.isPlayable || targetAppUrl === '#play-quiz' || app.id === 'app-real-mente-agil-quiz') {
      if (onPlayQuiz) {
        onPlayQuiz();
      } else {
        window.dispatchEvent(new CustomEvent('open_quiz_game'));
      }
      return;
    }

    if (isInstalled) {
      // If it has an external link, redirect/open it
      if (targetAppUrl && targetAppUrl.startsWith('http')) {
        try {
          const win = window.open(targetAppUrl, '_blank', 'noopener,noreferrer');
          if (!win) {
            setLaunchNotice(`Iniciando ${app.title}... Se a nova aba foi bloqueada pelo navegador, acesse: ${targetAppUrl}`);
          } else {
            setLaunchNotice(`Abrindo ${app.title} em nova aba...`);
            setTimeout(() => setLaunchNotice(null), 3500);
          }
        } catch {
          setLaunchNotice(`Acesse o aplicativo diretamente em: ${targetAppUrl}`);
        }
        return;
      }

      // Standalone app already in library
      setLaunchNotice(`O aplicativo ${app.title} já está instalado na sua Biblioteca e pronto para uso!`);
      setTimeout(() => setLaunchNotice(null), 4000);
    } else if (app.price > 0) {
      setPaymentCustomPrice(undefined);
      setShowPaymentModal(true);
    } else {
      // Free app: install and redirect immediately to the target URL
      handleInstall();
      if (targetAppUrl && targetAppUrl.startsWith('http')) {
        try {
          const win = window.open(targetAppUrl, '_blank', 'noopener,noreferrer');
          if (!win) {
            setLaunchNotice(`Instalado! Se a aba não abrir automaticamente, acesse: ${targetAppUrl}`);
          } else {
            setLaunchNotice(`Instalado com sucesso! Abrindo ${app.title} em nova aba...`);
            setTimeout(() => setLaunchNotice(null), 3500);
          }
        } catch {
          setLaunchNotice(`Instalado com sucesso! Acesse em: ${targetAppUrl}`);
        }
      }
    }
  };

  const handleTestPurchase = () => {
    setPaymentCustomPrice(1.00);
    setShowPaymentModal(true);
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTitle.trim() || !reviewComment.trim()) return;
    addReview(app.id, reviewRating, reviewTitle.trim(), reviewComment.trim());
    setReviewTitle('');
    setReviewComment('');
    setShowReviewForm(false);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: app.title,
          text: app.tagline,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} maxWidth="xl" showCloseButton={true}>
      <div className="space-y-6">
        {/* App Header Info */}
        <div className="flex gap-4 items-start">
          <img
            src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
            alt={app.title}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shadow-lg border border-slate-200 dark:border-slate-700/80 shrink-0"
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                {app.categoryName}
              </span>
              {app.featured && (
                <Badge variant="purple" size="sm">
                  <Sparkles className="w-3 h-3" /> Destaque
                </Badge>
              )}
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
              {app.title}
            </h2>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span>{app.developerName}</span>
              {app.developerVerified && (
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 inline" />
              )}
              {(isAdmin || (currentUser && app.submitterUserId === currentUser.id)) && (
                <>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setShowEditModal(true)}
                    className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
                    title="Editar informações do aplicativo"
                  >
                    <Edit3 className="w-3 h-3" />
                    Editar Aplicativo
                  </button>
                </>
              )}
            </div>

            {/* Downloads & Ratings Quick Badges */}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{app.rating.toFixed(1)}</span>
                <span className="text-slate-400 dark:text-slate-500 font-normal">({app.reviewsCount})</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{app.downloadsCount.toLocaleString('pt-BR')} downloads</span>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {(app.isPlayable || app.id === 'app-real-mente-agil-quiz') && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (onPlayQuiz) {
                      onPlayQuiz();
                    } else {
                      window.dispatchEvent(new CustomEvent('open_quiz_game'));
                    }
                  }}
                  leftIcon={<Play className="w-4 h-4 fill-current text-white" />}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold shadow-md shadow-indigo-500/25 ring-2 ring-indigo-500/20"
                >
                  Jogar Agora
                </Button>
              )}

              <Button
                variant={isInstalled || installedSuccess ? 'secondary' : 'primary'}
                size="sm"
                onClick={handleActionClick}
                leftIcon={
                  isInstalled || installedSuccess ? (
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                  ) : app.price > 0 ? (
                    <CreditCard className="w-4 h-4" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )
                }
                id={`btn-install-${app.id}`}
              >
                {isInstalled
                  ? 'Abrir'
                  : installedSuccess
                  ? 'Instalado!'
                  : app.price === 0
                  ? 'Instalar'
                  : `Instalar • R$ ${app.price.toFixed(2).replace('.', ',')}`}
              </Button>

              {/* Botão de Teste R$ 1,00 Mercado Pago (visível para apps com preço OU com compras internas/assinatura) */}
              {(app.price > 0 || currentApp.hasInAppPurchases || currentApp.monetizationModel === 'free_with_iap' || currentApp.monetizationModel === 'free_with_subscription') && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (itemsToRender.length > 0) {
                      handleBuyInAppItem(itemsToRender[0]);
                    } else {
                      setSelectedInAppItem(null);
                      handleTestPurchase();
                    }
                  }}
                  leftIcon={<FlaskConical className="w-4 h-4 text-amber-500" />}
                  className="border-amber-400/80 dark:border-amber-700/80 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 font-semibold cursor-pointer shadow-xs"
                  id={`btn-test-purchase-${app.id}`}
                  title="Testar compra com R$ 1,00 via Mercado Pago e auditar Webhook e Split 80/20"
                >
                  Teste R$ 1,00 (Mercado Pago)
                </Button>
              )}

              {/* Botão de Assinatura Recorrente Oficial (Mercado Pago Preapproval) */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSubscriptionModal(true)}
                leftIcon={<RefreshCw className="w-4 h-4 text-indigo-500" />}
                className="border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 font-semibold cursor-pointer shadow-xs"
                id={`btn-subscribe-${app.id}`}
                title="Assinar plano recorrente (Mensal, Trimestral ou Anual) com período de teste opcional"
              >
                Assinar Plano
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleFavorite(app.id)}
                className={`transition-colors ${
                  isFav ? 'text-rose-500 border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/20' : ''
                }`}
                aria-label="Favoritar"
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleShare}
                aria-label="Compartilhar"
              >
                <Share2 className="w-4 h-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" />
                {copiedLink && <span className="text-[10px] text-emerald-600 dark:text-emerald-400 ml-1">Copiado!</span>}
              </Button>
            </div>
          </div>
        </div>

        {/* Instant Installation Feedback Alert */}
        {installSuccessToast && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between gap-3 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold">Aplicativo Adicionado!</span>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                  <strong>{app.title}</strong> foi instalado e salvo com sucesso na sua Biblioteca.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full shrink-0">
              Na Biblioteca
            </span>
          </div>
        )}

        {/* Launch Notice Alert */}
        {launchNotice && (
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs flex items-center justify-between gap-3 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{launchNotice}</span>
            </div>
            <button
              onClick={() => setLaunchNotice(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Playable Game Highlight Banner */}
        {(app.isPlayable || app.id === 'app-real-mente-agil-quiz') && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-indigo-900 via-slate-900 to-purple-950 text-white flex items-center justify-between shadow-md border border-indigo-500/30">
            <div className="space-y-1 min-w-0 pr-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Gamepad2 className="w-4 h-4" /> Jogo Oficial da Plataforma
              </div>
              <p className="text-xs text-slate-300 line-clamp-1 sm:line-clamp-none">
                Jogue agora diretamente no app com perguntas originais, cronômetro e ranking!
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (onPlayQuiz) {
                  onPlayQuiz();
                } else {
                  window.dispatchEvent(new CustomEvent('open_quiz_game'));
                }
              }}
              leftIcon={<Play className="w-3.5 h-3.5 fill-current text-indigo-600" />}
              className="bg-white hover:bg-indigo-50 text-indigo-950 font-bold shrink-0 text-xs px-3 shadow-xs"
            >
              Jogar Agora
            </Button>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center">
          <div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-medium">Avaliação</span>
            <div className="flex items-center justify-center gap-1 font-bold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{app.rating.toFixed(1)}</span>
            </div>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">{app.reviewsCount} notas</span>
          </div>

          <div className="bg-indigo-50/70 dark:bg-indigo-950/40 p-2 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 shadow-2xs">
            <span className="text-[10px] text-indigo-700 dark:text-indigo-300 block uppercase font-bold tracking-wider">Downloads</span>
            <div className="flex items-center justify-center gap-1 font-black text-sm text-indigo-950 dark:text-indigo-100 mt-0.5">
              <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>
                {app.downloadsCount > 999
                  ? `${(app.downloadsCount / 1000).toFixed(1)}k`
                  : app.downloadsCount}
              </span>
            </div>
            <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80 font-medium">Instalações reais</span>
          </div>

          <div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-medium">Tamanho</span>
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100 block mt-0.5">{app.sizeMb} MB</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">PWA Leve</span>
          </div>

          <div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-medium">Versão</span>
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100 block mt-0.5">{app.version}</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">PWA Ready</span>
          </div>
        </div>

        {/* URL do Aplicativo (PWA/Link de acesso) */}
        {targetAppUrl && targetAppUrl.startsWith('http') && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/10 dark:bg-indigo-400/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                    URL do Aplicativo (PWA/Link de acesso)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Hospedagem oficial e execução web direta
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyAppUrl(targetAppUrl)}
                  leftIcon={copiedAppUrl ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  className="text-xs h-8 px-2.5"
                >
                  {copiedAppUrl ? 'Copiado!' : 'Copiar Link'}
                </Button>
                <a
                  href={targetAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Acessar
                </a>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono text-indigo-600 dark:text-indigo-400 break-all select-all flex items-center justify-between gap-2">
              <span className="truncate">{targetAppUrl}</span>
            </div>
          </div>
        )}

        {/* Monetization Model & Status Card */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-600/10 dark:bg-indigo-400/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                {currentApp.monetizationModel === 'free_no_monetization' ? (
                  <Sparkles className="w-4 h-4" />
                ) : currentApp.monetizationModel === 'free_with_subscription' ? (
                  <CreditCard className="w-4 h-4" />
                ) : (
                  <ShoppingBag className="w-4 h-4" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                  {currentApp.monetizationModel === 'free_no_monetization'
                    ? '100% Gratuito (Sem Monetização)'
                    : currentApp.monetizationModel === 'free_with_subscription'
                    ? 'Gratuito com opção de Assinatura para Anunciantes'
                    : 'Gratuito + Compras Internas'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {currentApp.monetizationModel === 'free_no_monetization'
                    ? 'Acesso irrestrito sem taxas ou compras'
                    : currentApp.monetizationModel === 'free_with_subscription'
                    ? 'Uso livre para usuários • Planos para anunciantes'
                    : 'Download gratuito • Itens e pacotes adicionais'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {currentApp.status === 'draft' || currentApp.monetizationStatus === 'draft_pending_pricing' ? (
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Rascunho (Preços a Confirmar)
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded-md">
                  Preços Confirmados
                </span>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowEditModal(true)}
                className="text-xs h-7 px-2.5 font-medium"
                leftIcon={<Edit3 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />}
              >
                Editar Aplicativo
              </Button>
            </div>
          </div>

          {/* Detailed note about draft or specific items */}
          {(currentApp.monetizationModel === 'free_with_iap' || currentApp.hasInAppPurchases) && (
            <div className="pt-1 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Compras Internas Disponíveis ({itemsToRender.length})
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-md border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  Pagamento Seguro via Mercado Pago PIX
                </span>
              </div>

              {itemsToRender.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {itemsToRender.map((item) => {
                    const isPurchased = purchasedItemIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                          isPurchased
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/80 shadow-xs'
                            : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-xs'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                              {item.name}
                            </h5>
                            {item.badge && (
                              <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                            {item.description}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                          <div className="flex flex-col">
                            {item.originalPrice && item.originalPrice > item.price && (
                              <span className="text-[10px] text-slate-400 line-through">
                                De R$ {item.originalPrice.toFixed(2).replace('.', ',')}
                              </span>
                            )}
                            <div className="flex items-center gap-1">
                              <span className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-400">
                                R$ {item.price.toFixed(2).replace('.', ',')}
                              </span>
                              {item.price === 1.0 && (
                                <span className="text-[9px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-1 py-0.2 rounded border border-amber-200 dark:border-amber-800">
                                  Teste
                                </span>
                              )}
                            </div>
                          </div>

                          {isPurchased ? (
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-lg flex items-center gap-1 border border-emerald-300 dark:border-emerald-800">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              Adquirido
                            </span>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleBuyInAppItem(item)}
                              className="text-xs font-bold px-3 py-1 h-7.5 bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
                              id={`btn-buy-iap-${item.id}`}
                              leftIcon={<ShoppingBag className="w-3.5 h-3.5" />}
                            >
                              Comprar
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="pt-1 text-xs text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/60 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/50">
                  <p className="leading-relaxed">
                    {currentApp.inAppPurchasesDetails || 'Itens opcionais e pacotes no app.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {currentApp.monetizationModel === 'free_with_subscription' && (
            <div className="pt-1 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold text-indigo-700 dark:text-indigo-400 text-xs sm:text-sm block">
                  Opção de Assinatura para Anunciantes:
                </span>
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-800 flex items-center gap-1">
                  <FlaskConical className="w-3 h-3 text-amber-600" />
                  Teste R$ 1,00 Mercado Pago
                </span>
              </div>
              {itemsToRender.length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5">
                  {itemsToRender.map((item) => {
                    const isPurchased = purchasedItemIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                          isPurchased
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/80 shadow-xs'
                            : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-xs'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                              {item.name}
                            </h5>
                            {item.badge && (
                              <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <span className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-400">
                              R$ {item.price.toFixed(2).replace('.', ',')}
                            </span>
                            <span className="text-[9px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-1 py-0.2 rounded border border-amber-200 dark:border-amber-800">
                              Teste
                            </span>
                          </div>
                          {isPurchased ? (
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-lg flex items-center gap-1 border border-emerald-300 dark:border-emerald-800">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              Assinatura Ativa
                            </span>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleBuyInAppItem(item)}
                              className="text-xs font-bold px-3 py-1 h-7.5 bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
                              id={`btn-buy-sub-${item.id}`}
                              leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                            >
                              Assinar
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="leading-relaxed text-xs text-slate-600 dark:text-slate-300">
                  {currentApp.subscriptionDetails ||
                    'Planos para corretores e imobiliárias destacarem imóveis (Valores fixos em rascunho até confirmação).'}
                </p>
              )}
            </div>
          )}

          {currentApp.monetizationModel === 'free_no_monetization' && (
            <div className="pt-1 text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 p-2 rounded-xl border border-emerald-200/60 dark:border-emerald-900/50">
              Este aplicativo é 100% gratuito para toda a comunidade, sem anúncios intrusivos ou cobranças internas.
            </div>
          )}
        </div>

        {/* 80/20 Creator Commission Transparency Card */}
        <div className="bg-gradient-to-r from-emerald-50/80 via-slate-50 to-indigo-50/80 dark:from-emerald-950/40 dark:via-slate-900 dark:to-indigo-950/40 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4" />
              Economia do Criador (80/20)
            </span>
            <Badge variant="success" size="sm">
              Divisão Transparente
            </Badge>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Nesta plataforma, <strong>{Math.round(split.creatorRate * 100)}% da receita</strong> vai
            diretamente para o estúdio criador (<strong>{app.developerName}</strong>), e apenas{' '}
            <strong>{Math.round(split.platformRate * 100)}%</strong> é retido para manter a
            infraestrutura e indexação PWA.
          </p>

          {app.price > 0 && (
            <div className="flex items-center gap-3 pt-1 text-xs font-mono">
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                Criador recebe: R$ {split.creatorEarnings.toFixed(2)}
              </span>
              <span className="text-slate-400 dark:text-slate-500">•</span>
              <span className="text-slate-600 dark:text-slate-400">
                Plataforma: R$ {split.platformEarnings.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Banner de Homologação / Teste de Compra Mercado Pago */}
        {(app.price > 0 || currentApp.hasInAppPurchases || currentApp.monetizationModel === 'free_with_iap' || currentApp.monetizationModel === 'free_with_subscription') && (
          <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-between gap-3 text-xs flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm block">
                  Homologação Mercado Pago (Pagamento Real R$ 1,00)
                </span>
                <span className="text-slate-600 dark:text-slate-400 text-[11px] block mt-0.5">
                  Gere um pagamento real simulando R$ 1,00 para auditar o Webhook oficial e a divisão de comissão (R$ 0,80 criador / R$ 0,20 plataforma).
                </span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (itemsToRender.length > 0) {
                  handleBuyInAppItem(itemsToRender[0]);
                } else {
                  setSelectedInAppItem(null);
                  handleTestPurchase();
                }
              }}
              className="text-xs font-bold shrink-0 cursor-pointer border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50"
              id="btn-test-purchase-banner"
            >
              Testar Compra R$ 1,00
            </Button>
          </div>
        )}

        {/* Screenshots Carousel & Interactive Gallery */}
        {currentApp.screenshots && currentApp.screenshots.length > 0 && (
          <ScreenshotGallery
            screenshots={currentApp.screenshots}
            appTitle={currentApp.title}
          />
        )}

        {/* Description & Tags */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Sobre este aplicativo
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {app.description}
          </p>

          {app.tags && app.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {app.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Developer Info Section */}
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-700 dark:text-slate-200">
              {app.developerName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{app.developerName}</span>
                {app.developerVerified && (
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 inline" />
                )}
              </div>
              <span className="text-xs text-slate-500">Desenvolvedor Verificado</span>
            </div>
          </div>
          <Badge variant="outline" size="sm">
            80% Repasse
          </Badge>
        </div>

        {/* Reviews Section */}
        <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Avaliações de Usuários ({reviews.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Feedback verificado da comunidade</p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="text-xs"
            >
              {showReviewForm ? 'Cancelar' : 'Avaliar App'}
            </Button>
          </div>

          {/* New Review Form */}
          {showReviewForm && (
            <form
              onSubmit={handleAddReview}
              className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3"
            >
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase">Sua Avaliação</h4>

              {/* Star selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Nota:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 text-slate-300 dark:text-slate-600 hover:text-amber-400 transition cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <Input
                placeholder="Título da sua resenha (ex: Incrível e veloz!)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                required
              />

              <Textarea
                rows={3}
                placeholder="Conte o que você mais gostou ou o que poderia melhorar..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                required
              />

              <Button type="submit" variant="primary" size="sm" className="w-full">
                Publicar Avaliação
              </Button>
            </form>
          )}

          {/* Reviews List */}
          <div className="space-y-3">
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                Nenhuma avaliação enviada ainda. Seja o primeiro a avaliar!
              </p>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-slate-50/90 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src={rev.userAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                        alt={rev.userName}
                        className="w-6 h-6 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                      />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{rev.userName}</span>
                    </div>
                    <Rating score={rev.rating} size="sm" showNumber={false} />
                  </div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">{rev.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rev.comment}</p>

                  {rev.developerResponse && (
                    <div className="mt-2 pl-3 border-l-2 border-indigo-500 text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900/80 p-2 rounded-r-lg border border-slate-200/80 dark:border-transparent">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-300 block mb-0.5">
                        Resposta de {app.developerName}:
                      </span>
                      {rev.developerResponse.comment}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>

    {showEditModal && (
      <EditAppModal
        app={currentApp}
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
      />
    )}

    {showPaymentModal && (
      <PaymentModal
        app={currentApp}
        isOpen={showPaymentModal}
        initialCustomPrice={paymentCustomPrice}
        inAppItem={selectedInAppItem}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentCustomPrice(undefined);
          setSelectedInAppItem(null);
        }}
        onPaymentSuccess={() => {
          setShowPaymentModal(false);
          setPaymentCustomPrice(undefined);
          setSelectedInAppItem(null);
          setInstalledSuccess(true);
        }}
      />
    )}

    {showSubscriptionModal && (
      <SubscriptionModal
        app={currentApp}
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        onSubscribed={() => {
          setInstalledSuccess(true);
        }}
      />
    )}
  </>
);
};

export const AppDetailModal = React.memo(AppDetailModalBase);
