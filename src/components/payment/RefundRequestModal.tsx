import React, { useState } from 'react';
import {
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Send,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { AppItem, RefundRequest } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';

interface RefundRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  app: AppItem | null;
  orderId?: string;
  transactionId?: string;
  amount?: number;
  onSuccess?: (refund: RefundRequest) => void;
}

const COMMON_REASONS = [
  'Comprei por engano ou duplicidade.',
  'O aplicativo apresentou instabilidades ou erro na execução.',
  'O conteúdo não atendeu ao que foi anunciado na loja.',
  'Problemas de compatibilidade com meu dispositivo.',
  'Outro motivo específico (detalhado abaixo).',
];

export const RefundRequestModal: React.FC<RefundRequestModalProps> = ({
  isOpen,
  onClose,
  app,
  orderId,
  transactionId,
  amount,
  onSuccess,
}) => {
  const { requestRefund, getRefundForApp } = useDatabase();
  const { currentUser } = useAuth();

  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successRefund, setSuccessRefund] = useState<RefundRequest | null>(null);

  if (!app) return null;

  const existingRefund = getRefundForApp(app.id);
  const effectiveAmount = amount ?? (app.price > 0 ? app.price : 9.90);

  const handlePresetSelect = (preset: string) => {
    setSelectedPreset(preset);
    if (preset !== 'Outro motivo específico (detalhado abaixo).') {
      setReason(preset);
    } else {
      setReason('');
    }
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalReason = reason.trim();
    if (!finalReason || finalReason.length < 5) {
      setError('Por favor, informe uma justificativa válida para o pedido de reembolso (mínimo 5 caracteres).');
      return;
    }

    setSubmitting(true);
    try {
      const result = requestRefund({
        orderId,
        transactionId,
        appId: app.id,
        appName: app.title,
        appIcon: app.iconUrl,
        amount: effectiveAmount,
        reason: finalReason,
      });

      if (!result.success || !result.refund) {
        setError(result.error || 'Falha ao solicitar reembolso.');
        return;
      }

      setSuccessRefund(result.refund);
      if (onSuccess) {
        onSuccess(result.refund);
      }
    } catch (err: any) {
      setError(err?.message || 'Erro inesperado ao registrar solicitação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setReason('');
    setSelectedPreset('');
    setError(null);
    setSuccessRefund(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Solicitar Reembolso"
      subtitle="Processo transparente com análise pela moderação e estorno Mercado Pago."
      size="md"
    >
      <div className="space-y-4">
        {/* Header with App Info */}
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
          <img
            src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150'}
            alt={app.title}
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
          />
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {app.title}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {app.categoryName || 'Aplicativo'} • Desenvolvido por {app.developerName}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Valor a ser estornado: R$ {effectiveAmount.toFixed(2).replace('.', ',')}
              </span>
            </div>
          </div>
        </div>

        {/* Existing active refund alert */}
        {existingRefund && !successRefund && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs space-y-1.5">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Solicitação já registrada para este item</span>
            </div>
            <p className="text-amber-700 dark:text-amber-400 text-[11px] leading-relaxed">
              Status atual: <strong className="uppercase">{existingRefund.status}</strong>. Seu pedido foi enviado em{' '}
              {new Date(existingRefund.requestedAt).toLocaleDateString('pt-BR')} e está visível no painel da administração.
            </p>
            {existingRefund.rejectionReason && existingRefund.status === 'rejeitado' && (
              <div className="p-2 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-[11px] mt-1">
                <strong>Justificativa da moderação:</strong> {existingRefund.rejectionReason}
              </div>
            )}
          </div>
        )}

        {/* Success screen */}
        {successRefund ? (
          <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-3 animate-in fade-in">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                Solicitação de Reembolso Enviada!
              </h4>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 max-w-sm mx-auto">
                Seu pedido foi registrado com status <strong>"Solicitado"</strong> e já está disponível para análise da moderação no Painel Admin.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-200 dark:border-emerald-800/60 text-[11px] text-slate-600 dark:text-slate-300 text-left space-y-1">
              <p>
                <strong>Protocolo:</strong> <span className="font-mono text-xs">{successRefund.id}</span>
              </p>
              <p>
                <strong>Valor solicitado:</strong> R$ {successRefund.amount.toFixed(2).replace('.', ',')}
              </p>
              <p>
                <strong>Importante:</strong> Após aprovação da moderação, o acesso ao app será revogado e o estorno do valor será processado via Mercado Pago.
              </p>
            </div>
            <div className="pt-2 flex justify-center">
              <Button variant="primary" size="sm" onClick={handleClose}>
                Entendido
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Rules notice box */}
            <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/50 text-xs text-indigo-900 dark:text-indigo-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Como funciona o reembolso?</span>
              </div>
              <ul className="list-disc list-inside text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5 ml-1">
                <li>O pedido entra com status <strong>"Solicitado"</strong> e vai para análise no Painel Admin.</li>
                <li>Se <strong>Aprovado</strong>, o acesso ao item/app é revogado imediatamente e o estorno é autorizado.</li>
                <li>Se <strong>Rejeitado</strong>, você receberá a justificativa da recusa e manterá seu acesso ao app.</li>
                <li>O estorno real do dinheiro deve ser processado pelo Mercado Pago quando a integração da API de reembolso estiver configurada.</li>
              </ul>
            </div>

            {/* Quick Reason Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Selecione o motivo principal:
              </label>
              <div className="space-y-1.5">
                {COMMON_REASONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePresetSelect(p)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs transition cursor-pointer flex items-center justify-between ${
                      selectedPreset === p
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-900 dark:text-indigo-200 font-semibold'
                        : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <span>{p}</span>
                    {selectedPreset === p && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Detailed reason textarea */}
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Detalhes da solicitação <span className="text-rose-500">*</span>:
              </label>
              <textarea
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setError(null);
                }}
                rows={3}
                placeholder="Descreva detalhadamente o motivo pelo qual você deseja o reembolso deste aplicativo..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition"
                required
              />
              <span className="text-[10px] text-slate-400 block text-right">
                {reason.length} caracteres (mínimo 5)
              </span>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClose}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={submitting || reason.trim().length < 5}
                leftIcon={<Send className="w-3.5 h-3.5" />}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                {submitting ? 'Enviando...' : 'Enviar Solicitação de Reembolso'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
