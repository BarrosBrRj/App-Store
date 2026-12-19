import React, { useState } from 'react';
import {
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Zap,
  Tag,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { AppItem, BillingPeriod } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { subscriptionRepository } from '../../db/repositories/subscriptionRepository';
import { paymentApiClient } from '../../services/paymentApiClient';

interface SubscriptionModalProps {
  app: AppItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSubscribed?: () => void;
}

interface PlanOption {
  id: 'monthly' | 'quarterly' | 'yearly';
  name: string;
  period: BillingPeriod;
  price: number;
  perMonthPrice: number;
  discountBadge?: string;
  features: string[];
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  app,
  isOpen,
  onClose,
  onSubscribed,
}) => {
  const { currentUser } = useAuth();

  const [selectedPlanId, setSelectedPlanId] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [trialDays, setTrialDays] = useState<number>(0); // teste nunca pré-marcado
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    subId: string;
    checkoutUrl?: string;
    planName: string;
    trialDays?: number;
  } | null>(null);

  if (!app) return null;

  // Preço base calculado a partir do preço do app ou padrão justo
  const baseMonthly = app.price && app.price > 0 ? app.price : 19.90;
  const baseQuarterly = parseFloat((baseMonthly * 3 * 0.85).toFixed(2)); // 15% desc
  const baseYearly = parseFloat((baseMonthly * 12 * 0.70).toFixed(2)); // 30% desc

  const plans: PlanOption[] = [
    {
      id: 'monthly',
      name: 'Plano Mensal',
      period: 'monthly',
      price: baseMonthly,
      perMonthPrice: baseMonthly,
      features: [
        'Acesso irrestrito a todos os recursos',
        'Atualizações contínuas de versão',
        'Cancele quando quiser pelo painel',
      ],
    },
    {
      id: 'quarterly',
      name: 'Plano Trimestral',
      period: 'quarterly',
      price: baseQuarterly,
      perMonthPrice: parseFloat((baseQuarterly / 3).toFixed(2)),
      discountBadge: 'Economize 15%',
      features: [
        'Cobrança a cada 3 meses',
        'Economia garantida no ciclo',
        'Suporte prioritário do desenvolvedor',
      ],
    },
    {
      id: 'yearly',
      name: 'Plano Anual Premium',
      period: 'yearly',
      price: baseYearly,
      perMonthPrice: parseFloat((baseYearly / 12).toFixed(2)),
      discountBadge: 'Melhor Valor (-30%)',
      features: [
        'Cobrança anual com desconto máximo',
        'Acesso a betas e recursos VIP',
        'Selo de apoiador na comunidade',
      ],
    },
  ];

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  const handleSubscribe = async () => {
    if (!currentUser) {
      setErrorMessage('Por favor, faça login na sua conta para assinar.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      // 1. Criar a assinatura no backend via Mercado Pago Preapproval
      const res = await paymentApiClient.createSubscription({
        appId: app.id,
        appName: app.title,
        appIcon: app.iconUrl,
        planId: selectedPlan.id,
        planName: `${app.title} - ${selectedPlan.name}`,
        price: selectedPlan.price,
        trialDays: trialDays > 0 ? trialDays : 0,
        payer: {
          id: currentUser.id,
          email: currentUser.email,
          name: currentUser.name,
        },
        developerId: app.developerId || 'dev-001',
        developerName: app.developerName || 'Desenvolvedor Verificado',
      });

      // 2. Registra a assinatura no repositório de persistência do frontend
      const newSub = subscriptionRepository.createSubscription({
        userId: currentUser.id,
        userEmail: currentUser.email,
        userName: currentUser.name,
        appId: app.id,
        appName: app.title,
        appIcon: app.iconUrl,
        developerId: app.developerId || 'dev-001',
        developerName: app.developerName || 'Desenvolvedor Verificado',
        planId: selectedPlan.id,
        planName: `${app.title} - ${selectedPlan.name}`,
        price: selectedPlan.price,
        billingPeriod: selectedPlan.period,
        trialDays: trialDays > 0 ? trialDays : undefined,
        preapprovalId: res.preapprovalId,
        checkoutUrl: res.checkoutUrl,
        externalReference: res.externalReference,
        status: trialDays > 0 ? 'trialing' : 'active',
      });

      setSuccessInfo({
        subId: newSub.id,
        checkoutUrl: res.checkoutUrl,
        planName: selectedPlan.name,
        trialDays: trialDays > 0 ? trialDays : undefined,
      });

      if (onSubscribed) {
        onSubscribed();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao processar assinatura com o Mercado Pago.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title="Assinatura Recorrente Oficial">
      {successInfo ? (
        <div className="space-y-6 text-center py-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
              Assinatura Iniciada com Sucesso!
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              Você assinou o <strong>{successInfo.planName}</strong> do aplicativo{' '}
              <strong>{app.title}</strong>.
            </p>
            {successInfo.trialDays ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mt-2">
                <Sparkles className="w-3.5 h-3.5" />
                Período de Degustação: {successInfo.trialDays} dias grátis ativos!
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mt-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Assinatura confirmada e ativa
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-left text-xs space-y-2 max-w-md mx-auto">
            <div className="flex justify-between">
              <span className="text-slate-500">Gateway:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Mercado Pago (Preapproval)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Renovações Seguras:</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                Confirmadas estritamente via Webhook oficial
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Cancelamento:</span>
              <span className="text-slate-700 dark:text-slate-300">A qualquer momento no seu perfil</span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setSuccessInfo(null);
                onClose();
              }}
            >
              Concluir & Voltar ao App
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header do App */}
          <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
            <img
              src={app.iconUrl}
              alt={app.title}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-base">{app.title}</h4>
                <Badge variant="indigo" size="sm">Recorrente</Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Por {app.developerName || 'Desenvolvedor Oficial'} • Pagamento via Mercado Pago
              </p>
            </div>
          </div>

          {/* Seletor de Período de Teste (Trial) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Período de Degustação / Teste Grátis (Opcional):
              </span>
              <span className="text-[11px] font-normal text-slate-500">Sem cobrança imediata</span>
            </label>
            <div className="grid grid-cols-4 gap-2 text-xs">
              {[
                { label: 'Sem teste', days: 0 },
                { label: '7 Dias', days: 7 },
                { label: '14 Dias', days: 14 },
                { label: '30 Dias', days: 30 },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setTrialDays(opt.days)}
                  className={`p-2.5 rounded-xl border font-semibold text-center transition cursor-pointer ${
                    trialDays === opt.days
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-600 dark:text-indigo-300 ring-2 ring-indigo-500/20 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Seleção de Planos: Mensal, Trimestral, Anual */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Escolha a Periodicidade do Plano:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {plans.map((p) => {
                const isSelected = selectedPlanId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPlanId(p.id)}
                    className={`p-4 rounded-2xl border transition cursor-pointer relative flex flex-col justify-between ${
                      isSelected
                        ? 'bg-indigo-50/50 dark:bg-indigo-950/40 border-indigo-500 dark:border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {p.discountBadge && (
                      <span className="absolute -top-2.5 right-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-xs">
                        {p.discountBadge}
                      </span>
                    )}

                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                        {p.name}
                      </h5>
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                          R$ {p.price.toFixed(2).replace('.', ',')}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          /{p.period === 'monthly' ? 'mês' : p.period === 'quarterly' ? 'tri' : 'ano'}
                        </span>
                      </div>
                      {p.period !== 'monthly' && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block">
                          Equivale a R$ {p.perMonthPrice.toFixed(2).replace('.', ',')}/mês
                        </span>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-3 space-y-1">
                      {p.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                          <CheckCircle2 className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Resumo de Faturamento e Garantias do Mercado Pago */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>Plano Selecionado:</span>
              <strong className="font-bold">{selectedPlan.name} (R$ {selectedPlan.price.toFixed(2).replace('.', ',')})</strong>
            </div>
            <div className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>Primeira Cobrança:</span>
              <span>
                {trialDays > 0 ? (
                  <strong className="text-indigo-600 dark:text-indigo-400 font-bold">
                    R$ 0,00 hoje (cobrança após {trialDays} dias)
                  </strong>
                ) : (
                  <strong>R$ {selectedPlan.price.toFixed(2).replace('.', ',')} hoje</strong>
                )}
              </span>
            </div>
            <div className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>Cancelamento:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                Livre e imediato a qualquer momento
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Processado via <strong>Mercado Pago Preapproval</strong>. Renovações confirmadas estritamente via Webhook.
              </span>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Botões de Ação */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="ghost" size="md" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSubscribe}
              isLoading={loading}
              leftIcon={<CreditCard className="w-4 h-4" />}
            >
              {trialDays > 0 ? `Iniciar Degustação de ${trialDays} Dias` : 'Confirmar Assinatura'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
