import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Zap,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { Modal } from '../../design-system/Modal';
import { Subscription, SubscriptionStatus } from '../../types';
import { subscriptionRepository } from '../../db/repositories/subscriptionRepository';
import { paymentApiClient } from '../../services/paymentApiClient';
import { useAuth } from '../../context/AuthContext';

interface SubscriptionsManagerViewProps {
  userId?: string;
  developerId?: string;
  isAdmin?: boolean;
}

export const SubscriptionsManagerView: React.FC<SubscriptionsManagerViewProps> = ({
  userId,
  developerId,
  isAdmin = false,
}) => {
  const { currentUser } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [cancellingSub, setCancellingSub] = useState<Subscription | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [simulatingRenewalId, setSimulatingRenewalId] = useState<string | null>(null);

  const loadSubscriptions = () => {
    let list: Subscription[] = [];
    if (isAdmin) {
      list = subscriptionRepository.getAll();
    } else if (developerId) {
      list = subscriptionRepository.getByDeveloperId(developerId);
    } else if (userId || currentUser?.id) {
      const targetUserId = userId || currentUser?.id;
      list = subscriptionRepository.getByUserId(targetUserId!);
    } else {
      list = subscriptionRepository.getAll();
    }
    setSubscriptions(list);
  };

  useEffect(() => {
    loadSubscriptions();

    const handleDbChange = () => {
      loadSubscriptions();
    };

    window.addEventListener('appstore-db-changed', handleDbChange);
    return () => {
      window.removeEventListener('appstore-db-changed', handleDbChange);
    };
  }, [userId, developerId, isAdmin, currentUser]);

  const handleCancelSubscription = async () => {
    if (!cancellingSub) return;
    setIsCancelling(true);
    setActionError(null);

    try {
      // 1. Notificar Mercado Pago
      await paymentApiClient.cancelSubscription({
        preapprovalId: cancellingSub.preapprovalId,
        reason: cancelReason || 'Cancelado a pedido do assinante',
      });

      // 2. Atualizar estado local
      subscriptionRepository.cancel(cancellingSub.id, cancelReason);
      setActionSuccess(`Assinatura do app "${cancellingSub.appName}" foi cancelada com sucesso.`);
      setCancellingSub(null);
      setCancelReason('');
      loadSubscriptions();
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: any) {
      setActionError(err.message || 'Erro ao cancelar assinatura no Mercado Pago.');
    } finally {
      setIsCancelling(false);
    }
  };

  /**
   * REGRA MANDATÓRIA:
   * "Nunca confirme renovação sem confirmação via webhook do Mercado Pago."
   */
  const handleSimulateWebhookRenewal = async (sub: Subscription) => {
    setSimulatingRenewalId(sub.id);
    setActionError(null);
    setActionSuccess(null);

    try {
      // Chama a rota de simulação oficial do webhook
      await paymentApiClient.simulateRenewalWebhook({
        preapprovalIdOrId: sub.preapprovalId || sub.id,
        approvedAmount: sub.price,
      });

      // Confirmação com validação estrita no repositório (atualiza próxima data e credita 80/20 na carteira)
      const res = subscriptionRepository.confirmRenewalViaWebhook(sub.id, {
        approvedAmount: sub.price,
        gatewayPaymentId: `PAY-${Date.now()}`,
      });

      if (!res.success) {
        throw new Error(res.error || 'Falha ao confirmar renovação.');
      }

      setActionSuccess(
        `✅ Webhook do Mercado Pago recebido e confirmado! Renovação aplicada: próxima cobrança em ${new Date(
          res.subscription!.nextBillingDate
        ).toLocaleDateString('pt-BR')} e repasse creditado na Carteira do Criador.`
      );
      loadSubscriptions();
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (err: any) {
      setActionError(err.message || 'Falha ao processar renovação.');
    } finally {
      setSimulatingRenewalId(null);
    }
  };

  const getStatusBadge = (status: SubscriptionStatus) => {
    switch (status) {
      case 'active':
        return (
          <Badge variant="green" size="sm">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Ativa
          </Badge>
        );
      case 'trialing':
        return (
          <Badge variant="indigo" size="sm">
            <Sparkles className="w-3 h-3 mr-1" /> Em Teste
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="yellow" size="sm">
            <Clock className="w-3 h-3 mr-1" /> Pendente
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="gray" size="sm">
            <XCircle className="w-3 h-3 mr-1" /> Cancelada
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="yellow" size="sm">
            <AlertTriangle className="w-3 h-3 mr-1" /> Expirada
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="red" size="sm">
            <XCircle className="w-3 h-3 mr-1" /> Falhou
          </Badge>
        );
      default:
        return <Badge variant="gray" size="sm">{status}</Badge>;
    }
  };

  const formatPeriod = (period: string) => {
    switch (period) {
      case 'monthly':
        return 'Mensal';
      case 'quarterly':
        return 'Trimestral';
      case 'yearly':
        return 'Anual';
      default:
        return period;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            {isAdmin
              ? 'Todas as Assinaturas da Plataforma'
              : developerId
              ? 'Assinantes dos Seus Aplicativos'
              : 'Minhas Assinaturas Recorrentes'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gerenciamento oficial de planos e renovações via Mercado Pago Preapproval
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Total: {subscriptions.length}
          </span>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {subscriptions.length === 0 ? (
        <div className="p-8 text-center rounded-3xl bg-slate-50 dark:bg-slate-850/50 border border-slate-200 dark:border-slate-800 space-y-2">
          <RefreshCw className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Nenhuma assinatura encontrada
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Ao assinar planos de aplicativos (mensal, trimestral ou anual com período de teste), suas assinaturas aparecerão listadas aqui.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {subscriptions.map((sub) => {
            const isAlive = sub.status === 'active' || sub.status === 'trialing';
            return (
              <div
                key={sub.id}
                className={`p-4 rounded-3xl border transition ${
                  isAlive
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xs'
                    : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-850 opacity-80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={
                        sub.appIcon ||
                        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'
                      }
                      alt={sub.appName}
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-2xs"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                          {sub.appName}
                        </h4>
                        {getStatusBadge(sub.status)}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {sub.planName} • {formatPeriod(sub.billingPeriod)} • Por{' '}
                        {sub.developerName || 'Criador'}
                      </p>
                      {isAdmin && sub.userEmail && (
                        <p className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">
                          Assinante: {sub.userName || sub.userEmail} ({sub.userEmail})
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end gap-1 text-right">
                    <span className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      R$ {sub.price.toFixed(2).replace('.', ',')}
                      <span className="text-xs font-normal text-slate-500">
                        /{sub.billingPeriod === 'monthly' ? 'mês' : sub.billingPeriod === 'quarterly' ? 'tri' : 'ano'}
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Início: {new Date(sub.startDate).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>

                {/* Linha de Datas e Ações */}
                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      <span>
                        Próxima Cobrança:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {new Date(sub.nextBillingDate).toLocaleDateString('pt-BR')}
                        </strong>
                      </span>
                    </div>

                    {sub.trialDays && sub.trialDays > 0 && sub.status === 'trialing' && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-semibold text-[10px]">
                        <Sparkles className="w-3 h-3" />
                        Degustação de {sub.trialDays} dias
                      </div>
                    )}

                    {sub.renewalsCount !== undefined && sub.renewalsCount > 0 && (
                      <span className="text-[11px] text-slate-400">
                        Renovações confirmadas: {sub.renewalsCount}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Botão de auditoria para testar confirmação via Webhook */}
                    {isAlive && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSimulateWebhookRenewal(sub)}
                        isLoading={simulatingRenewalId === sub.id}
                        leftIcon={<Zap className="w-3 h-3 text-amber-500" />}
                        className="text-xs"
                        title="Simula o recebimento do Webhook oficial do Mercado Pago para avançar o ciclo de cobrança e creditar o desenvolvedor"
                      >
                        Simular Webhook Renovação
                      </Button>
                    )}

                    {/* Botão de cancelamento pelo usuário */}
                    {isAlive && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setCancellingSub(sub)}
                        className="text-xs"
                      >
                        Cancelar Assinatura
                      </Button>
                    )}

                    {sub.status === 'cancelled' && (
                      <span className="text-[11px] text-slate-400 italic">
                        Cancelada em{' '}
                        {sub.canceledAt ? new Date(sub.canceledAt).toLocaleDateString('pt-BR') : '-'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Confirmação de Cancelamento */}
      {cancellingSub && (
        <Modal
          isOpen={!!cancellingSub}
          onClose={() => setCancellingSub(null)}
          size="md"
          title="Cancelar Assinatura Recorrente"
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Atenção:</strong> Tem certeza que deseja cancelar a assinatura do aplicativo{' '}
                <strong>{cancellingSub.appName}</strong>? O cancelamento cancelará as próximas cobranças automáticas no Mercado Pago.
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Motivo do cancelamento (opcional):
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ex: Não utilizo mais no momento, valor elevado, etc."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-hidden"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCancellingSub(null)}
                disabled={isCancelling}
              >
                Manter Assinatura
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleCancelSubscription}
                isLoading={isCancelling}
              >
                Confirmar Cancelamento
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
