import React, { useState, useEffect } from 'react';
import {
  Receipt,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  QrCode,
  CreditCard,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Percent,
  DollarSign,
} from 'lucide-react';
import { PaymentTransactionRecord } from '../../types/payment';
import { paymentApiClient } from '../../services/paymentApiClient';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { AppItem, RefundRequest, RefundStatus } from '../../types';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { RefundRequestModal } from './RefundRequestModal';

interface TransactionHistoryViewProps {
  buyerId?: string;
  developerId?: string;
  isAdmin?: boolean;
}

export const TransactionHistoryView: React.FC<TransactionHistoryViewProps> = ({
  buyerId,
  developerId,
  isAdmin,
}) => {
  const { currentUser } = useAuth();
  const { apps, refundRequests } = useDatabase();
  const [transactions, setTransactions] = useState<PaymentTransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Refund modal state
  const [selectedRefundApp, setSelectedRefundApp] = useState<AppItem | null>(null);
  const [selectedTx, setSelectedTx] = useState<PaymentTransactionRecord | null>(null);

  const fetchTransactions = async () => {
    try {
      const list = await paymentApiClient.listTransactions({
        buyerId: isAdmin ? undefined : buyerId || currentUser?.id,
        developerId: isAdmin ? undefined : developerId,
      });
      setTransactions(list);
    } catch (err) {
      console.warn('Erro ao listar transações:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [buyerId, developerId, isAdmin, currentUser]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTransactions();
  };

  const handleRequestRefund = (t: PaymentTransactionRecord) => {
    let matchedApp = apps.find((a) => a.id === t.appId);
    if (!matchedApp) {
      matchedApp = {
        id: t.appId,
        title: t.appName,
        slug: t.appId,
        developerId: t.developerId,
        developerName: t.developerName,
        developerVerified: true,
        tagline: t.appName,
        description: t.appName,
        iconUrl: t.appIcon || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200',
        bannerUrl: '',
        screenshots: [],
        categoryId: 'cat-all',
        categoryName: 'Aplicativos',
        type: 'app',
        pricingType: 'paid',
        price: t.grossAmount,
        currency: 'BRL',
        rating: 5,
        reviewsCount: 1,
        downloadsCount: 1,
        sizeMb: 10,
        version: '1.0.0',
        releaseDate: t.createdAt,
        updatedDate: t.createdAt,
        pwaUrl: '#',
        tags: [],
        status: 'published',
      };
    }
    setSelectedRefundApp(matchedApp);
    setSelectedTx(t);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/50">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Aprovado via Webhook
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/50 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Pendente Webhook
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800/50">
            <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> Rejeitado
          </span>
        );
      case 'refunded':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800/50">
            <RotateCcw className="w-3.5 h-3.5 text-purple-600" /> Estornado
          </span>
        );
      default:
        return <Badge variant="gray">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Extrato de Vendas & Pagamentos (Mercado Pago)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Registros auditáveis com garantia de comissão mínima de 20%
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          className="text-xs cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </Button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-400">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-500" />
          Carregando extrato de transações...
        </div>
      ) : transactions.length === 0 ? (
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-1 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-medium">Nenhuma transação registrada até o momento.</p>
          <p className="text-[11px]">
            As transações realizadas via Pix ou Cartão no Mercado Pago aparecerão aqui em tempo real.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {transactions.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
                    {t.paymentMethod === 'pix' ? (
                      <QrCode className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <CreditCard className="w-4 h-4 text-indigo-600" />
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                      {t.appName}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-2">
                      {new Date(t.createdAt).toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>

                <div>{getStatusBadge(t.status)}</div>
              </div>

              {/* Detalhamento do Split 80/20 com Mínimo 20% Garantido */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50/80 dark:bg-slate-950/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/60">
                <div>
                  <span className="text-[10px] text-slate-400 block">Valor Bruto</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    R$ {t.grossAmount.toFixed(2).replace('.', ',')}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block">Comissão Plataforma (Mín. 20%)</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    R$ {t.platformFeeAmount.toFixed(2).replace('.', ',')} ({t.platformFeePercentage}%)
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block">Líquido do Criador</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    R$ {t.creatorNetAmount.toFixed(2).replace('.', ',')}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block">ID Mercado Pago</span>
                  <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300 truncate block" title={t.externalReference}>
                    {t.externalReference.substring(0, 16)}...
                  </span>
                </div>
              </div>

              {/* Informação adicional de comprador ou desenvolvedor & Ação de Reembolso */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span>
                    Comprador: <strong className="text-slate-700 dark:text-slate-300">{t.buyerEmail}</strong>
                  </span>
                  {t.confirmedAt && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      • Webhook: {new Date(t.confirmedAt).toLocaleTimeString('pt-BR')}
                    </span>
                  )}
                </div>

                {/* Refund Status or Request Refund Action */}
                <div className="flex items-center gap-1.5">
                  {(() => {
                    const refund = refundRequests.find(
                      (r) =>
                        r.transactionId === t.id ||
                        r.transactionId === t.externalReference ||
                        (r.appId === t.appId &&
                          (r.userId === (currentUser?.id || t.buyerId) ||
                            r.userEmail === t.buyerEmail))
                    );

                    if (refund) {
                      return (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            refund.status === 'solicitado'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300'
                              : refund.status === 'em_analise'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300'
                              : refund.status === 'aprovado'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300'
                              : refund.status === 'rejeitado'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300'
                              : 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300'
                          }`}
                          title={refund.rejectionReason || refund.gatewayNotice || ''}
                        >
                          Reembolso: {refund.status.toUpperCase()}
                        </span>
                      );
                    }

                    if (t.status === 'approved') {
                      return (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRequestRefund(t)}
                          className="text-[11px] py-0.5 px-2.5 h-auto text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          leftIcon={<RotateCcw className="w-3 h-3" />}
                        >
                          Solicitar Reembolso
                        </Button>
                      );
                    }

                    return null;
                  })()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Solicitação de Reembolso disparado do Histórico */}
      <RefundRequestModal
        isOpen={!!selectedRefundApp}
        onClose={() => {
          setSelectedRefundApp(null);
          setSelectedTx(null);
        }}
        app={selectedRefundApp}
        transactionId={selectedTx?.externalReference || selectedTx?.id}
        amount={selectedTx?.grossAmount}
        onSuccess={() => {
          fetchTransactions();
        }}
      />
    </div>
  );
};
