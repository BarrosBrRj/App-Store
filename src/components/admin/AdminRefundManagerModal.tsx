import React, { useState } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  ShieldAlert,
  Send,
  User,
  DollarSign,
  Package,
  Info,
  Check,
  FileText,
} from 'lucide-react';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { RefundRequest, RefundStatus } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { paymentApiClient } from '../../services/paymentApiClient';

interface AdminRefundManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminRefundManagerModal: React.FC<AdminRefundManagerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { refundRequests, updateRefundStatus } = useDatabase();
  const { currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Selected item for action
  const [selectedRefund, setSelectedRefund] = useState<RefundRequest | null>(null);
  const [targetStatus, setTargetStatus] = useState<RefundStatus | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [processingGateway, setProcessingGateway] = useState(false);

  const pendingCount = refundRequests.filter(
    (r) => r.status === 'solicitado' || r.status === 'em_analise'
  ).length;

  const handleOpenAction = (refund: RefundRequest, status: RefundStatus) => {
    setSelectedRefund(refund);
    setTargetStatus(status);
    setRejectionReason('');
    setAdminNotes('');
    setActionError(null);
  };

  const handleCloseAction = () => {
    setSelectedRefund(null);
    setTargetStatus(null);
    setRejectionReason('');
    setAdminNotes('');
    setActionError(null);
  };

  const handleExecuteStatusUpdate = async () => {
    if (!selectedRefund || !targetStatus) return;
    setActionError(null);

    if (targetStatus === 'rejeitado' && !rejectionReason.trim()) {
      setActionError('A justificativa da recusa é estritamente obrigatória para ser enviada ao usuário.');
      return;
    }

    setProcessingGateway(true);
    try {
      // Se estiver aprovando ou concluindo, executa chamada ao provider de pagamentos
      let gatewayResultNotice = '';
      if (targetStatus === 'aprovado' || targetStatus === 'processando' || targetStatus === 'concluido') {
        if (selectedRefund.transactionId) {
          const res = await paymentApiClient.refundPayment({
            transactionId: selectedRefund.transactionId,
            amount: selectedRefund.amount,
            reason: adminNotes || rejectionReason || 'Reembolso aprovado pelo administrador',
          });
          if (res?.message) {
            gatewayResultNotice = res.message;
          }
        }
      }

      const result = updateRefundStatus(selectedRefund.id, targetStatus, {
        adminNotes: adminNotes.trim() || (gatewayResultNotice ? `[Gateway]: ${gatewayResultNotice}` : undefined),
        rejectionReason: rejectionReason.trim() || undefined,
      });

      if (!result.success) {
        setActionError(result.error || 'Falha ao atualizar status do reembolso.');
        return;
      }

      setActionSuccess(
        `Reembolso #${selectedRefund.id} atualizado para "${targetStatus.toUpperCase()}". ${
          targetStatus === 'aprovado' ? 'Acesso ao app revogado com sucesso.' : ''
        }`
      );
      handleCloseAction();
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: any) {
      setActionError(err?.message || 'Erro ao processar transição de status.');
    } finally {
      setProcessingGateway(false);
    }
  };

  const filteredRefunds = refundRequests.filter((r) => {
    const matchesTab = activeTab === 'all' || r.status === activeTab;
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      r.appName.toLowerCase().includes(term) ||
      r.userName.toLowerCase().includes(term) ||
      r.userEmail.toLowerCase().includes(term) ||
      r.id.toLowerCase().includes(term) ||
      (r.reason && r.reason.toLowerCase().includes(term));
    return matchesTab && matchesSearch;
  });

  const getStatusBadge = (status: RefundStatus) => {
    switch (status) {
      case 'solicitado':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Solicitado
          </span>
        );
      case 'em_analise':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
            <Search className="w-3.5 h-3.5 text-blue-600" /> Em Análise
          </span>
        );
      case 'aprovado':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Aprovado (Acesso Revogado)
          </span>
        );
      case 'rejeitado':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Rejeitado
          </span>
        );
      case 'processando':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
            <RefreshCw className="w-3.5 h-3.5 text-purple-600 animate-spin" /> Processando MP
          </span>
        );
      case 'concluido':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
            <Check className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" /> Concluído
          </span>
        );
      default:
        return <Badge variant="gray">{status}</Badge>;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Gestão de Reembolsos & Estornos (Mercado Pago)"
      subtitle="Painel administrativo de moderação de pedidos de devolução de compras e revogação de acessos."
      size="xl"
    >
      <div className="space-y-4">
        {/* Banner com a regra oficial da plataforma */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-purple-950/40 border border-purple-200 dark:border-purple-800/60 flex items-start gap-3 shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="text-xs text-purple-950 dark:text-purple-200 space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm">Política de Moderação & Estorno Financeiro</span>
              <span className="text-[10px] bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200 px-2 py-0.5 rounded-full font-bold">
                Mercado Pago
              </span>
            </div>
            <p className="text-[11px] text-purple-900/80 dark:text-purple-300 leading-relaxed">
              Ao <strong>Aprovar</strong>, o valor é estornado e o <strong>acesso ao item/app é revogado imediatamente</strong> da conta do comprador. Ao <strong>Rejeitar</strong>, a justificativa é enviada ao usuário em sua central de notificações. O estorno real do dinheiro deve ser processado pelo Mercado Pago quando a integração de reembolso da API estiver configurada.
            </p>
          </div>
        </div>

        {/* Global Action Success / Error Notifications */}
        {actionSuccess && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Filter Tabs & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 text-xs font-semibold">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'solicitado', label: 'Solicitados', count: pendingCount },
              { id: 'em_analise', label: 'Em Análise' },
              { id: 'aprovado', label: 'Aprovados' },
              { id: 'rejeitado', label: 'Rejeitados' },
              { id: 'processando', label: 'Processando' },
              { id: 'concluido', label: 'Concluídos' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 px-2.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === tab.id
                    ? 'bg-purple-600 text-white shadow-xs font-bold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por app, comprador ou ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-purple-500"
            />
          </div>
        </div>

        {/* Action Panel Drawer when an item is selected */}
        {selectedRefund && targetStatus && (
          <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border-2 border-purple-300 dark:border-purple-800 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-purple-200 dark:border-purple-800/60 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-purple-950 dark:text-purple-200 uppercase tracking-wider">
                  Confirmar Ação: {targetStatus.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  ({selectedRefund.id} • {selectedRefund.appName})
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleCloseAction} className="text-xs">
                Cancelar
              </Button>
            </div>

            {targetStatus === 'aprovado' && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Atenção: Revogação de Acesso Imediata
                </p>
                <p className="text-[11px] leading-relaxed">
                  Ao aprovar, o aplicativo <strong>"{selectedRefund.appName}"</strong> será <strong>removido imediatamente da biblioteca do comprador</strong> ({selectedRefund.userEmail}). O estorno de <strong>R$ {selectedRefund.amount.toFixed(2).replace('.', ',')}</strong> será autorizado via Mercado Pago.
                </p>
              </div>
            )}

            {targetStatus === 'rejeitado' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  Justificativa da Rejeição (Enviada diretamente ao usuário) <span className="text-rose-500">*</span>:
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={2}
                  placeholder="Ex: O período de garantia de reembolso expirou, ou o aplicativo foi amplamente utilizado..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Anotações internas do administrador (opcional):
              </label>
              <input
                type="text"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Ex: Comprovante de estorno enviado / protocolo do gateway..."
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            {actionError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" onClick={handleCloseAction} disabled={processingGateway}>
                Cancelar
              </Button>
              <Button
                variant={targetStatus === 'rejeitado' ? 'danger' : 'primary'}
                size="sm"
                onClick={handleExecuteStatusUpdate}
                disabled={processingGateway || (targetStatus === 'rejeitado' && !rejectionReason.trim())}
                className={
                  targetStatus === 'aprovado'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : targetStatus === 'rejeitado'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-purple-600 hover:bg-purple-700 text-white'
                }
              >
                {processingGateway ? 'Processando...' : `Confirmar (${targetStatus.toUpperCase()})`}
              </Button>
            </div>
          </div>
        )}

        {/* List of Refund Requests */}
        {filteredRefunds.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 space-y-1 text-xs">
            <RotateCcw className="w-6 h-6 mx-auto mb-1 text-slate-400" />
            <p className="font-semibold">Nenhuma solicitação de reembolso encontrada.</p>
            <p className="text-[11px]">
              Quando um usuário solicitar reembolso pela Biblioteca ou Histórico, o pedido aparecerá aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {filteredRefunds.map((refund) => (
              <div
                key={refund.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 transition hover:border-purple-300 dark:hover:border-purple-800"
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={refund.appIcon || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100'}
                      alt={refund.appName}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-100 dark:border-slate-800 shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                          {refund.appName}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          #{refund.id}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Comprador: <strong className="text-slate-700 dark:text-slate-300">{refund.userName}</strong> ({refund.userEmail})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800">
                      R$ {refund.amount.toFixed(2).replace('.', ',')}
                    </span>
                    {getStatusBadge(refund.status)}
                  </div>
                </div>

                {/* Motivo do Reembolso */}
                <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-850/80 border border-slate-100 dark:border-slate-800/60 text-xs space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    <span>Motivo informado pelo comprador</span>
                    <span>Solicitado em: {new Date(refund.requestedAt).toLocaleString('pt-BR')}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 text-xs italic leading-relaxed">
                    "{refund.reason}"
                  </p>
                </div>

                {/* Justificativa de Recusa ou Notas Administrativas se houver */}
                {refund.rejectionReason && (
                  <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-900 dark:text-rose-200 space-y-0.5">
                    <span className="font-bold block text-[10px] uppercase tracking-wider text-rose-700 dark:text-rose-400">
                      Justificativa enviada ao usuário:
                    </span>
                    <p className="text-[11px]">{refund.rejectionReason}</p>
                  </div>
                )}

                {refund.gatewayNotice && (
                  <div className="flex items-center gap-1.5 text-[11px] text-indigo-700 dark:text-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/30 px-3 py-1.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40">
                    <Info className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                    <span>{refund.gatewayNotice}</span>
                  </div>
                )}

                {/* Actions row for Administrator */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60 text-xs">
                  <span className="text-[10px] text-slate-400">
                    {refund.reviewedAt ? `Revisado em ${new Date(refund.reviewedAt).toLocaleDateString('pt-BR')} por ${refund.reviewedBy || 'Admin'}` : 'Pendente de avaliação inicial'}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {refund.status === 'solicitado' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenAction(refund, 'em_analise')}
                        className="text-xs py-1 px-2.5 h-auto text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 hover:bg-blue-50"
                      >
                        Colocar em Análise
                      </Button>
                    )}

                    {(refund.status === 'solicitado' || refund.status === 'em_analise') && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenAction(refund, 'rejeitado')}
                          className="text-xs py-1 px-2.5 h-auto text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-50"
                        >
                          Rejeitar (com Justificativa)
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleOpenAction(refund, 'aprovado')}
                          className="text-xs py-1 px-3 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          Aprovar (Revogar Acesso & Estornar)
                        </Button>
                      </>
                    )}

                    {refund.status === 'aprovado' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenAction(refund, 'processando')}
                          className="text-xs py-1 px-2.5 h-auto text-purple-700 dark:text-purple-300 border-purple-200 hover:bg-purple-50"
                        >
                          Marcar como Processando
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleOpenAction(refund, 'concluido')}
                          className="text-xs py-1 px-3 h-auto bg-slate-800 hover:bg-slate-900 text-white"
                        >
                          Finalizar como Concluído
                        </Button>
                      </>
                    )}

                    {refund.status === 'processando' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenAction(refund, 'concluido')}
                        className="text-xs py-1 px-3 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        Confirmar Conclusão do Estorno
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};
