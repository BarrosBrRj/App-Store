import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  QrCode,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Info,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Search,
} from 'lucide-react';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { AppItem, InAppPurchaseItem } from '../../types';
import { PaymentMethod, PaymentTransactionRecord } from '../../types/payment';
import { paymentApiClient, PaymentGatewayConfig } from '../../services/paymentApiClient';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';

interface PaymentModalProps {
  app: AppItem | null;
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess?: (transaction: PaymentTransactionRecord) => void;
  initialCustomPrice?: number;
  inAppItem?: InAppPurchaseItem | null;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  app,
  isOpen,
  onClose,
  onPaymentSuccess,
  initialCustomPrice,
  inAppItem,
}) => {
  const { currentUser } = useAuth();
  const { addToLibrary, platformConfig } = useDatabase();

  const [paymentMethod] = useState<PaymentMethod>('pix');
  const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState<boolean>(false);
  const [copiedPixKey, setCopiedPixKey] = useState<boolean>(false);
  const [isConfirmingPix, setIsConfirmingPix] = useState<boolean>(false);
  const [copiedWebhookUrl, setCopiedWebhookUrl] = useState<boolean>(false);

  const OFFICIAL_PIX_KEY = 'staelbarros48@gmail.com';

  // Estado da transação ativa
  const [transaction, setTransaction] = useState<PaymentTransactionRecord | null>(null);
  const [isSyncingGateway, setIsSyncingGateway] = useState<boolean>(false);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const recordItemPurchase = useCallback(() => {
    if (!inAppItem) return;
    try {
      const current = JSON.parse(localStorage.getItem('appstore_purchased_inapp_items') || '[]');
      if (!current.includes(inAppItem.id)) {
        current.push(inAppItem.id);
        localStorage.setItem('appstore_purchased_inapp_items', JSON.stringify(current));
        window.dispatchEvent(
          new CustomEvent('appstore-inapp-purchased', {
            detail: { itemId: inAppItem.id, appId: app?.id },
          })
        );
      }
    } catch (e) {
      console.warn('Erro ao salvar item comprado localmente:', e);
    }
  }, [inAppItem, app?.id]);

  // Carrega configurações do gateway
  useEffect(() => {
    if (isOpen) {
      paymentApiClient.getConfig().then(setGatewayConfig).catch(() => {});
      setErrorMessage(null);
      setTransaction(null);
      setCopiedPix(false);
    }
  }, [isOpen, app, initialCustomPrice, inAppItem]);

  // Polling para checagem estrita de confirmação via Webhook
  useEffect(() => {
    if (!isOpen || !transaction || transaction.status !== 'pending') {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      return;
    }

    pollIntervalRef.current = setInterval(async () => {
      try {
        const updated = await paymentApiClient.checkStatus(transaction.id);
        if (updated) {
          setTransaction(updated);

          // Quando o status mudar para 'approved' via Webhook
          if (updated.status === 'approved') {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            if (app) {
              addToLibrary(app.id);
              recordItemPurchase();
            }
            if (onPaymentSuccess) {
              onPaymentSuccess(updated);
            }
          }
        }
      } catch (err) {
        console.warn('[PaymentModal] Erro ao consultar status via polling:', err);
      }
    }, 3000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [isOpen, transaction, app, addToLibrary, onPaymentSuccess, recordItemPurchase]);

  if (!app) return null;

  // Preço real da operação: se inAppItem, preço do item; se app, preço do app (ou 9.90 fallback)
  const normalPrice = inAppItem
    ? inAppItem.price
    : app.price > 0
    ? app.price
    : 9.90;
  const grossAmount = initialCustomPrice !== undefined ? initialCustomPrice : normalPrice;

  // Trava de segurança da regra de negócio: comissão da plataforma NUNCA é inferior a 20%
  const platformFeePercentage = Math.max(20, platformConfig.platform_fee_percentage || 20);
  const platformFeeAmount = Number(((grossAmount * platformFeePercentage) / 100).toFixed(2));
  const creatorNetAmount = Number((grossAmount - platformFeeAmount).toFixed(2));

  const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/payments/webhook` : '/api/payments/webhook';

  // Iniciar pagamento
  const handleInitiatePayment = async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const buyerName = currentUser?.name || (currentUser?.email ? currentUser.email.split('@')[0] : 'Cliente');
      const buyerEmail = currentUser?.email || 'cliente@appstore.com';
      const buyerId = currentUser?.id || 'guest-buyer';

      const paymentTitle = inAppItem
        ? `${app.title} - ${inAppItem.name}`
        : app.title;

      const res = await paymentApiClient.createPayment({
        appId: app.id,
        appName: paymentTitle,
        appIcon: app.iconUrl,
        amount: grossAmount,
        buyer: {
          id: buyerId,
          name: buyerName,
          email: buyerEmail,
        },
        developerId: app.developerId || 'indie-developer',
        developerName: app.developerName || 'Desenvolvedor Indie',
        paymentMethod,
        installments: 1,
      });

      if (res.success && res.transaction) {
        setTransaction(res.transaction);
      } else {
        throw new Error(res.message || 'Não foi possível gerar a cobrança no Mercado Pago.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro inesperado ao conectar com o gateway de pagamento.');
    } finally {
      setLoading(false);
    }
  };

  // Copiar código Pix Copia e Cola
  const handleCopyPix = () => {
    if (transaction?.pixQrCode) {
      navigator.clipboard.writeText(transaction.pixQrCode);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    }
  };

  // Copiar chave Pix oficial staelbarros48@gmail.com
  const handleCopyPixKey = () => {
    navigator.clipboard.writeText(OFFICIAL_PIX_KEY);
    setCopiedPixKey(true);
    setTimeout(() => setCopiedPixKey(false), 2500);
  };

  // Confirmar pagamento Pix efetuado
  const handleConfirmPixPayment = async () => {
    if (!transaction) return;
    setIsConfirmingPix(true);
    setErrorMessage(null);
    try {
      const updated = await paymentApiClient.confirmPix(transaction.id);
      if (updated) {
        setTransaction(updated);
        if (updated.status === 'approved') {
          if (app) {
            addToLibrary(app.id);
            recordItemPurchase();
          }
          if (onPaymentSuccess) onPaymentSuccess(updated);
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao confirmar transferência Pix');
    } finally {
      setIsConfirmingPix(false);
    }
  };

  // Copiar URL do Webhook
  const handleCopyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhookUrl(true);
    setTimeout(() => setCopiedWebhookUrl(false), 2500);
  };

  // Sincronizar / Checar diretamente na API do Mercado Pago
  const handleSyncWithGateway = async () => {
    if (!transaction) return;
    setIsSyncingGateway(true);
    setErrorMessage(null);
    try {
      const updated = await paymentApiClient.syncWithGateway(transaction.id);
      if (updated) {
        setTransaction(updated);
        if (updated.status === 'approved') {
          if (app) {
            addToLibrary(app.id);
            recordItemPurchase();
          }
          if (onPaymentSuccess) onPaymentSuccess(updated);
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao consultar Mercado Pago');
    } finally {
      setIsSyncingGateway(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={inAppItem ? `Compra Interna • ${inAppItem.name}` : 'Finalizar Aquisição Segura'}
      size="md"
    >
      <div className="space-y-5">
        {/* Banner do Produto e Split 80/20 */}
        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          <img
            src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&h=100&fit=crop&q=80'}
            alt={app.title}
            className="w-13 h-13 rounded-2xl object-cover shadow-xs border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-slate-900 dark:text-slate-100 truncate text-sm sm:text-base">
                {inAppItem ? inAppItem.name : app.title}
              </h4>
              {inAppItem?.badge && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
                  {inAppItem.badge}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {inAppItem ? `${app.title} • Item de Compra Interna` : `Por ${app.developerName} • Licença Vitalícia`}
            </p>
            {inAppItem?.description && (
              <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                {inAppItem.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                80% Criador ({100 - platformFeePercentage}%) / 20% Plataforma (Mínimo)
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">Total</div>
            <div className="text-lg font-black text-indigo-800 dark:text-indigo-400">
              R$ {grossAmount.toFixed(2).replace('.', ',')}
            </div>
          </div>
        </div>

        {/* Mensagem de Erro se houver */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
            <div>
              <p className="font-semibold">Aviso do Gateway:</p>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* ETAPA 1: ESCOLHA DO MÉTODO E DADOS (Quando não há transação gerada) */}
        {/* ------------------------------------------------------------- */}
        {/* ------------------------------------------------------------- */}
        {/* ETAPA 1: PAGAMENTO VIA PIX (CHAVE OFICIAL STAELBARROS48@GMAIL.COM) */}
        {/* ------------------------------------------------------------- */}
        {!transaction && (
          <div className="space-y-4">
            {/* Bloco de Informações da Chave Pix Oficial */}
            <div className="p-4 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
                      Pagamento via Pix Oficial
                    </h4>
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                      Liberação imediata sem intermediários
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-300">
                  Pix Direto
                </span>
              </div>

              {/* Card da Chave Pix Oficial */}
              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                    Chave Pix Oficial (E-mail):
                  </span>
                  <span className="font-mono font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 select-all truncate block">
                    {OFFICIAL_PIX_KEY}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Titular: Alex Barros & Carlos Mendes
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={copiedPixKey ? 'outline' : 'primary'}
                  onClick={handleCopyPixKey}
                  className="shrink-0 text-xs cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {copiedPixKey ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 mr-1" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      <span>Copiar Chave</span>
                    </>
                  )}
                </Button>
              </div>

              <p className="text-[11px] text-emerald-800 dark:text-emerald-300/90 leading-tight">
                Clique abaixo para gerar o <strong>QR Code & Pix Copia e Cola</strong> no valor de <strong>R$ {grossAmount.toFixed(2).replace('.', ',')}</strong> ou transfira diretamente para a chave acima.
              </p>
            </div>

            {/* Quadro de Transparência da Divisão 80/20 */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-900/30 text-xs space-y-1.5">
              <div className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center justify-between">
                <span>Composição da Venda (Split Automático):</span>
                <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950 px-2 py-0.5 rounded-md">
                  Piso de 20% Garantido
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400 text-[11px]">
                <span>Valor Bruto da Licença:</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  R$ {grossAmount.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400 text-[11px]">
                <span>Repasse Líquido ao Criador ({100 - platformFeePercentage}%):</span>
                <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                  R$ {creatorNetAmount.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400 text-[11px]">
                <span>Comissão da Plataforma ({platformFeePercentage}% retido):</span>
                <span className="font-semibold text-indigo-800 dark:text-indigo-400">
                  R$ {platformFeeAmount.toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full justify-center shadow-md cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleInitiatePayment}
              disabled={loading}
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Gerando Pix...</span>
                </>
              ) : (
                <>
                  <QrCode className="w-4 h-4 mr-1.5" />
                  <span>Pagar R$ {grossAmount.toFixed(2).replace('.', ',')} via Pix</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* ETAPA 2: TRANSAÇÃO PENDENTE (PIX QR CODE & CHAVE DIRETA)       */}
        {/* ------------------------------------------------------------- */}
        {transaction && transaction.status === 'pending' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 animate-pulse mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-amber-900 dark:text-amber-300">
                  Aguardando Pagamento Pix Oficial (R$ {transaction.grossAmount.toFixed(2).replace('.', ',')})
                </p>
                <p className="text-amber-800 dark:text-amber-400 leading-relaxed">
                  Pague usando o QR Code abaixo, copie o código Pix ou transfira direto para a chave <strong>{OFFICIAL_PIX_KEY}</strong>.
                </p>
              </div>
            </div>

            {/* Detalhes do Pix */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Escaneie o QR Code no app do seu banco ou use a chave Pix:
              </div>

              {/* Exibição do QR Code */}
              <div className="flex justify-center">
                <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-200 inline-block">
                  {transaction.pixQrCodeBase64 ? (
                    <img
                      src={`data:image/png;base64,${transaction.pixQrCodeBase64}`}
                      alt="QR Code Pix"
                      className="w-44 h-44 object-contain mx-auto"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(transaction.pixQrCode || OFFICIAL_PIX_KEY)}`}
                      alt="QR Code Pix"
                      className="w-44 h-44 object-contain mx-auto"
                    />
                  )}
                </div>
              </div>

              {/* Card da Chave Pix Direta */}
              <div className="p-3 bg-emerald-50/80 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-left space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
                    Chave Pix Oficial (E-mail):
                  </span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 font-semibold px-2 py-0.5 rounded-full">
                    Titular: Alex Barros & Carlos Mendes
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="text"
                    readOnly
                    value={OFFICIAL_PIX_KEY}
                    className="flex-1 px-3 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-700 rounded-lg text-emerald-900 dark:text-emerald-200 select-all"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant={copiedPixKey ? 'outline' : 'primary'}
                    onClick={handleCopyPixKey}
                    className="shrink-0 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    {copiedPixKey ? (
                      <>
                        <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                        <span>Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 mr-1" />
                        <span>Copiar Chave</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Código Pix Copia e Cola */}
              {transaction.pixQrCode && (
                <div className="space-y-1.5 text-left">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Código Pix Copia e Cola:
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={transaction.pixQrCode}
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 select-all font-mono truncate"
                    />
                    <Button
                      variant={copiedPix ? 'outline' : 'secondary'}
                      size="sm"
                      onClick={handleCopyPix}
                      className="shrink-0 cursor-pointer text-xs"
                    >
                      {copiedPix ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 mr-1" />
                          <span>Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 mr-1" />
                          <span>Copiar</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Metadados da transação e Webhook Audit */}
            <div className="text-[11px] text-slate-600 dark:text-slate-400 space-y-2 bg-slate-100/80 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center">
                <span>Referência da Transação:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold">{transaction.externalReference}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Status da Transação:</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold">
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                  pendente
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>URL do Webhook:</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-[10px] text-slate-500 truncate max-w-[160px] sm:max-w-[220px]">
                    /api/payments/webhook
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyWebhookUrl}
                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Copiar URL completa do webhook"
                  >
                    {copiedWebhookUrl ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>Divisão Garantida:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Criador R$ {transaction.creatorNetAmount.toFixed(2)} (80%) • Plataforma R$ {transaction.platformFeeAmount.toFixed(2)} (20%)
                </span>
              </div>
            </div>

            {/* AÇÕES DE CONFIRMAÇÃO DO PIX */}
            <div className="space-y-2">
              <Button
                variant="primary"
                size="md"
                className="w-full justify-center text-xs font-semibold cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                onClick={handleConfirmPixPayment}
                disabled={isConfirmingPix}
              >
                {isConfirmingPix ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    <span>Confirmando Pagamento Pix...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                    <span>Já Fiz o Pix (Confirmar Pagamento)</span>
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="w-full justify-center text-xs font-medium cursor-pointer"
                onClick={handleSyncWithGateway}
                disabled={isSyncingGateway}
              >
                {isSyncingGateway ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    <span>Consultando Mercado Pago...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                    <span>Verificar Confirmação no Mercado Pago</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* ETAPA 3: APROVADO COM SUCESSO VIA WEBHOOK                     */}
        {/* ------------------------------------------------------------- */}
        {transaction && transaction.status === 'approved' && (
          <div className="space-y-4 py-2 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Pagamento Aprovado via Webhook com Sucesso!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
                A confirmação do <strong>Mercado Pago</strong> foi recebida e validada pelo backend. O app já está liberado na sua biblioteca!
              </p>
            </div>

            {/* Ficha Completa da Transação com Split Auditado */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-left text-xs space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1 flex justify-between">
                <span>Auditoria da Transação & Split 80/20</span>
                <span className="text-emerald-700 font-black">CONFIRMADO</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Referência Externa:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 text-[11px]">
                  {transaction.externalReference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ID Gateway Mercado Pago:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 text-[11px]">
                  {transaction.gatewayPaymentId || 'Confirmado via Webhook'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Valor Bruto Total:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  R$ {transaction.grossAmount.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <div className="flex justify-between bg-indigo-50/80 dark:bg-indigo-950/40 p-1.5 rounded-lg">
                <span className="text-indigo-900 dark:text-indigo-300 font-medium">
                  Comissão Plataforma (Mín. 20% Garantido):
                </span>
                <span className="font-bold text-indigo-700 dark:text-indigo-300">
                  R$ {transaction.platformFeeAmount.toFixed(2).replace('.', ',')} ({transaction.platformFeePercentage}%)
                </span>
              </div>
              <div className="flex justify-between bg-emerald-50/80 dark:bg-emerald-950/40 p-1.5 rounded-lg">
                <span className="text-emerald-900 dark:text-emerald-300 font-medium">
                  Repasse Líquido ao Criador ({100 - transaction.platformFeePercentage}%):
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  R$ {transaction.creatorNetAmount.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 text-[11px] pt-1 border-t border-slate-200 dark:border-slate-800">
                <span>Horário da Confirmação do Webhook:</span>
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {transaction.confirmedAt ? new Date(transaction.confirmedAt).toLocaleTimeString('pt-BR') : 'Recebido'}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full justify-center cursor-pointer shadow-md"
              onClick={onClose}
            >
              <Sparkles className="w-4 h-4 mr-1.5 text-amber-300" />
              <span>Concluir e Acessar Aplicativo</span>
            </Button>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* ETAPA 4: REJEITADO                                            */}
        {/* ------------------------------------------------------------- */}
        {transaction && transaction.status === 'rejected' && (
          <div className="space-y-4 py-2 text-center">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-600 dark:text-red-400 mx-auto">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Pagamento Não Aprovado
              </h3>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                {transaction.rejectionReason || 'O pagamento foi cancelado ou rejeitado pela operadora.'}
              </p>
            </div>
            <Button
              variant="outline"
              size="md"
              className="w-full justify-center cursor-pointer"
              onClick={() => setTransaction(null)}
            >
              <span>Tentar Novamente</span>
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
};
