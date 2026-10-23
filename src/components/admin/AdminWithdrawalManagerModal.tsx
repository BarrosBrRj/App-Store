import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  DollarSign,
  CheckCircle2,
  Clock,
  HelpCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Send,
  Sliders,
  FileCheck,
  Search,
  Filter,
} from 'lucide-react';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { WithdrawalRequest, WithdrawalStatus } from '../../types';
import { withdrawalRepository } from '../../db/repositories/withdrawalRepository';
import { configRepository } from '../../db/repositories/configRepository';
import { useAuth } from '../../context/AuthContext';
import { firestoreFinancialService } from '../../services/firestoreFinancialService';

interface AdminWithdrawalManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminWithdrawalManagerModal: React.FC<AdminWithdrawalManagerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { currentUser, isAdmin } = useAuth();
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Selected item for action
  const [selectedWdr, setSelectedWdr] = useState<WithdrawalRequest | null>(null);
  const [actionType, setActionType] = useState<WithdrawalStatus | null>(null);
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [paymentProof, setPaymentProof] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Configuração do valor mínimo de saque
  const [minPayoutInput, setMinPayoutInput] = useState<number>(50);
  const [minPayoutSaved, setMinPayoutSaved] = useState<boolean>(false);

  const loadData = async () => {
    const list = await withdrawalRepository.syncFromFirestore();
    setWithdrawals([...list]);
    const cfg = configRepository.getConfig();
    setMinPayoutInput(cfg.minPayoutAmount || 50);
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      const unsub = firestoreFinancialService.subscribeWithdrawals((cloudList) => {
        if (cloudList && cloudList.length > 0) {
          setWithdrawals([...cloudList]);
        }
      });
      return () => unsub();
    }
  }, [isOpen]);

  const handleUpdateMinPayout = () => {
    if (minPayoutInput <= 0) return;
    configRepository.updateConfig({ minPayoutAmount: minPayoutInput });
    setMinPayoutSaved(true);
    setTimeout(() => setMinPayoutSaved(false), 2500);
  };

  const handleExecuteStatusUpdate = () => {
    if (!selectedWdr || !actionType) return;
    setActionError(null);

    if (actionType === 'rejected' && !rejectionReason.trim()) {
      setActionError('O motivo da rejeição é estritamente obrigatório para estornar o saldo ao desenvolvedor.');
      return;
    }

    const adminName = currentUser?.name || 'Administrador do Sistema';
    const result = withdrawalRepository.updateStatus(selectedWdr.id, actionType, adminName, {
      adminNotes: adminNotes.trim() || undefined,
      rejectionReason: rejectionReason.trim() || undefined,
      paymentProof: paymentProof.trim() || undefined,
    });

    if (!result.success) {
      setActionError(result.error || 'Falha ao atualizar status.');
      return;
    }

    setActionSuccess(
      `Status do saque atualizado com sucesso para "${actionType.toUpperCase()}".`
    );
    loadData();
    setSelectedWdr(null);
    setActionType(null);
    setAdminNotes('');
    setRejectionReason('');
    setPaymentProof('');
    setTimeout(() => setActionSuccess(null), 3500);
  };

  const filtered = withdrawals.filter((w) => {
    const matchesFilter = filterStatus === 'all' || w.status === filterStatus;
    const matchesSearch =
      w.developerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.developerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.pixKey.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getStatusBadge = (status: WithdrawalStatus) => {
    switch (status) {
      case 'requested':
        return (
          <Badge variant="yellow" size="sm">
            <Clock className="w-3 h-3 mr-1" /> Solicitado
          </Badge>
        );
      case 'in_analysis':
        return (
          <Badge variant="indigo" size="sm">
            <HelpCircle className="w-3 h-3 mr-1" /> Em Análise
          </Badge>
        );
      case 'approved':
        return (
          <Badge variant="green" size="sm">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Aprovado
          </Badge>
        );
      case 'processing':
        return (
          <Badge variant="indigo" size="sm">
            <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Processando
          </Badge>
        );
      case 'paid':
        return (
          <Badge variant="green" size="sm">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Pago
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="red" size="sm">
            <XCircle className="w-3 h-3 mr-1" /> Rejeitado
          </Badge>
        );
      default:
        return <Badge variant="gray" size="sm">{status}</Badge>;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title="Gestão de Saques & Repasses (Aprovação Manual Mandatória)"
    >
      <div className="space-y-5">
        {/* Banner de Segurança Mandatório */}
        <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-purple-900 dark:text-purple-200">
              Protocolo de Segurança Financeira (Aprovação Manual Estrita)
            </h4>
            <p className="text-purple-700 dark:text-purple-300 leading-relaxed text-[11px]">
              Nenhum pagamento é executado de forma automática. Todo repasse para desenvolvedor exige validação e autorização manual do administrador. Ao rejeitar um saque, o saldo retido é devolvido imediatamente para o saldo disponível do criador.
            </p>
          </div>
        </div>

        {/* Configuração do Valor Mínimo de Saque */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-slate-500" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Valor Mínimo Configurável para Saque:
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <span className="absolute left-3 top-1.5 text-[11px] font-bold text-slate-400">R$</span>
              <input
                type="number"
                min="1"
                step="5"
                value={minPayoutInput}
                onChange={(e) => setMinPayoutInput(parseFloat(e.target.value) || 0)}
                className="w-24 pl-8 pr-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-slate-100"
              />
            </div>
            <Button variant="outline" size="sm" onClick={handleUpdateMinPayout} className="text-xs">
              Atualizar
            </Button>
            {minPayoutSaved && (
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Salvo!
              </span>
            )}
          </div>
        </div>

        {actionSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Filtros e Busca */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por desenvolvedor, email, chave..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs outline-hidden focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <span className="text-slate-400 text-[11px] flex items-center gap-1 mr-1">
              <Filter className="w-3 h-3" /> Estado:
            </span>
            {[
              { id: 'all', label: 'Todos' },
              { id: 'requested', label: 'Solicitados' },
              { id: 'in_analysis', label: 'Em Análise' },
              { id: 'approved', label: 'Aprovados' },
              { id: 'processing', label: 'Processando' },
              { id: 'paid', label: 'Pagos' },
              { id: 'rejected', label: 'Rejeitados' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setFilterStatus(st.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  filterStatus === st.id
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de Saques */}
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-slate-50 dark:bg-slate-850/50 border border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
              Nenhuma solicitação de saque encontrada com os filtros selecionados.
            </div>
          ) : (
            filtered.map((wdr) => (
              <div
                key={wdr.id}
                className="p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                        {wdr.developerName}
                      </h4>
                      {getStatusBadge(wdr.status)}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {wdr.developerEmail} • ID: {wdr.id}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-lg font-black text-slate-900 dark:text-slate-100 block">
                      R$ {wdr.amount.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Solicitado em: {new Date(wdr.requestedAt).toLocaleDateString('pt-BR')} às {new Date(wdr.requestedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {/* Dados de Pagamento */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Chave PIX ({wdr.pixKeyType.toUpperCase()}):</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200 select-all">
                      {wdr.pixKey}
                    </span>
                  </div>
                  {wdr.bankDetails && (
                    <div>
                      <span className="text-slate-500 block">Dados Bancários:</span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {wdr.bankDetails.bankName} • Ag: {wdr.bankDetails.agency} • Cc: {wdr.bankDetails.account}
                      </span>
                    </div>
                  )}
                  {wdr.reviewedBy && (
                    <div className="sm:col-span-2 text-slate-500">
                      Revisado por: <strong>{wdr.reviewedBy}</strong> em{' '}
                      {wdr.reviewedAt ? new Date(wdr.reviewedAt).toLocaleDateString('pt-BR') : '-'}
                    </div>
                  )}
                  {wdr.adminNotes && (
                    <div className="sm:col-span-2 text-indigo-600 dark:text-indigo-400">
                      Nota: {wdr.adminNotes}
                    </div>
                  )}
                  {wdr.rejectionReason && (
                    <div className="sm:col-span-2 text-rose-600 dark:text-rose-400">
                      Motivo Rejeição: {wdr.rejectionReason}
                    </div>
                  )}
                  {wdr.paymentProof && (
                    <div className="sm:col-span-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                      Comprovante: {wdr.paymentProof}
                    </div>
                  )}
                </div>

                {/* Ações Administrativas Manuais */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {wdr.status === 'requested' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedWdr(wdr);
                        setActionType('in_analysis');
                      }}
                      className="text-xs"
                    >
                      Colocar em Análise
                    </Button>
                  )}

                  {(wdr.status === 'requested' || wdr.status === 'in_analysis') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedWdr(wdr);
                        setActionType('approved');
                      }}
                      className="text-xs border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                    >
                      Aprovar Repasse
                    </Button>
                  )}

                  {wdr.status === 'approved' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedWdr(wdr);
                        setActionType('processing');
                      }}
                      className="text-xs"
                    >
                      Iniciar Processamento
                    </Button>
                  )}

                  {(wdr.status === 'approved' || wdr.status === 'processing') && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setSelectedWdr(wdr);
                        setActionType('paid');
                      }}
                      className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      Confirmar Pagamento (Pago)
                    </Button>
                  )}

                  {wdr.status !== 'paid' && wdr.status !== 'rejected' && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setSelectedWdr(wdr);
                        setActionType('rejected');
                      }}
                      className="text-xs"
                    >
                      Rejeitar Saque
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal de Confirmação de Transição de Estado */}
      {selectedWdr && actionType && (
        <Modal
          isOpen={true}
          onClose={() => {
            setSelectedWdr(null);
            setActionType(null);
          }}
          size="md"
          title={`Confirmar Ação Manual: ${actionType.toUpperCase()}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-1">
              <div>
                Desenvolvedor: <strong>{selectedWdr.developerName}</strong>
              </div>
              <div>
                Valor: <strong>R$ {selectedWdr.amount.toFixed(2).replace('.', ',')}</strong>
              </div>
              <div>
                Chave PIX: <strong className="font-mono">{selectedWdr.pixKey}</strong>
              </div>
            </div>

            {actionType === 'rejected' ? (
              <div className="space-y-1.5">
                <label className="font-bold text-rose-700 dark:text-rose-400">
                  Motivo da Rejeição (Obrigatório - será exibido ao criador e estornará o saldo):
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Ex: Chave PIX incorreta/inválida, titularidade divergente, etc."
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 outline-hidden focus:ring-2 focus:ring-rose-500/20"
                />
              </div>
            ) : actionType === 'paid' ? (
              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                  Ao confirmar como <strong>Pago</strong>, o saldo pendente é liquidado e gravado como transferido com sucesso.
                </div>
                <label className="font-bold text-slate-900 dark:text-slate-100 block">
                  Código ou Comprovante de Transferência PIX/TED (opcional):
                </label>
                <input
                  type="text"
                  value={paymentProof}
                  onChange={(e) => setPaymentProof(e.target.value)}
                  placeholder="Ex: E1234567820260922... ou TED-98421"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="font-bold text-slate-900 dark:text-slate-100">
                  Notas da Revisão (Opcional):
                </label>
                <input
                  type="text"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Ex: Chave conferida no Bacen. Aguardando lote das 14h."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 outline-hidden focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
            )}

            {actionError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                {actionError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedWdr(null);
                  setActionType(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                variant={actionType === 'rejected' ? 'danger' : 'primary'}
                size="sm"
                onClick={handleExecuteStatusUpdate}
              >
                Confirmar Transição
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </Modal>
  );
};
