import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  Building,
  Info,
} from 'lucide-react';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { PixKeyType, WithdrawalRequest } from '../../types';
import { withdrawalRepository } from '../../db/repositories/withdrawalRepository';
import { configRepository } from '../../db/repositories/configRepository';
import { developerRepository } from '../../db/repositories/developerRepository';

interface WithdrawalRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  developerId: string;
  developerName: string;
  developerEmail: string;
  availableBalance: number;
  onSuccess?: (withdrawal: WithdrawalRequest) => void;
}

export const WithdrawalRequestModal: React.FC<WithdrawalRequestModalProps> = ({
  isOpen,
  onClose,
  developerId,
  developerName,
  developerEmail,
  availableBalance,
  onSuccess,
}) => {
  const config = configRepository.getConfig();
  const minPayout = config.minPayoutAmount || 50.0;

  const isAlexOrOfficial =
    developerId === 'dev-001' ||
    developerId.includes('alex') ||
    developerEmail?.toLowerCase().includes('alex') ||
    developerEmail?.toLowerCase().includes('stael');

  const getRegisteredPixKey = () => {
    const dev = developerRepository.getById(developerId);
    if (
      dev?.payoutInfo?.pixKey &&
      dev.payoutInfo.pixKey !== 'asb178@gmail.com' &&
      dev.payoutInfo.pixKey !== 'alexstaelbarros@gmail.com'
    ) {
      return dev.payoutInfo.pixKey;
    }
    if (isAlexOrOfficial) {
      return 'staelbarros48@gmail.com';
    }
    return dev?.payoutInfo?.pixKey || developerEmail || '';
  };

  const [amount, setAmount] = useState<string>('');
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>('email');
  const [pixKey, setPixKey] = useState<string>(getRegisteredPixKey());
  const [bankName, setBankName] = useState<string>('');
  const [agency, setAgency] = useState<string>('');
  const [account, setAccount] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<WithdrawalRequest | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPixKey(getRegisteredPixKey());
      setPixKeyType('email');
    }
  }, [isOpen, developerId, developerEmail]);

  const parsedAmount = parseFloat(amount.replace(',', '.')) || 0;

  const handleMax = () => {
    setAmount(availableBalance.toFixed(2));
    setErrorMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (parsedAmount <= 0) {
      setErrorMessage('Por favor, informe um valor válido para o saque.');
      return;
    }

    if (parsedAmount < minPayout) {
      setErrorMessage(
        `O valor mínimo configurável para saque é de R$ ${minPayout.toFixed(2).replace('.', ',')}.`
      );
      return;
    }

    if (parsedAmount > availableBalance) {
      setErrorMessage(
        `Valor solicitado (R$ ${parsedAmount.toFixed(2).replace('.', ',')}) excede o saldo disponível (R$ ${availableBalance.toFixed(2).replace('.', ',')}).`
      );
      return;
    }

    if (!pixKey.trim()) {
      setErrorMessage('Por favor, informe sua Chave PIX para recebimento.');
      return;
    }

    setLoading(true);

    try {
      const result = withdrawalRepository.requestWithdrawal({
        developerId,
        developerName,
        developerEmail,
        amount: parsedAmount,
        pixKeyType,
        pixKey: pixKey.trim(),
        bankDetails: bankName || agency || account ? { bankName, agency, account } : undefined,
      });

      if (!result.success || !result.withdrawal) {
        setErrorMessage(result.error || 'Falha ao solicitar saque.');
        return;
      }

      setSuccessInfo(result.withdrawal);
      if (onSuccess) {
        onSuccess(result.withdrawal);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao processar solicitação.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    setSuccessInfo(null);
    setAmount('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleFinish}
      size="md"
      title="Solicitar Saque (Repasse do Criador)"
    >
      {successInfo ? (
        <div className="space-y-5 text-center py-3">
          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Solicitação de Saque Enviada!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              O valor de{' '}
              <strong className="text-slate-900 dark:text-slate-100 font-bold">
                R$ {successInfo.amount.toFixed(2).replace('.', ',')}
              </strong>{' '}
              foi retido no seu <strong>Saldo Pendente</strong> e encaminhado para análise manual do administrador.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">ID da Solicitação:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 font-semibold">{successInfo.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Chave PIX ({successInfo.pixKeyType.toUpperCase()}):</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{successInfo.pixKey}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status Atual:</span>
              <span className="text-amber-600 dark:text-amber-400 font-bold">Solicitado (Em Análise)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Regra de Segurança:</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                Aprovação 100% manual pelo Administrador
              </span>
            </div>
          </div>

          <div className="pt-2">
            <Button variant="primary" size="md" onClick={handleFinish} className="w-full justify-center">
              Fechar & Voltar à Carteira
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Card de Resumo do Saldo Disponível */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 block">
                Saldo Disponível para Saque:
              </span>
              <span className="text-2xl font-extrabold text-emerald-900 dark:text-emerald-100">
                R$ {availableBalance.toFixed(2).replace('.', ',')}
              </span>
            </div>
            <button
              type="button"
              onClick={handleMax}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
            >
              Sacar Tudo
            </button>
          </div>

          {/* Campo de Valor com Validação */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-slate-900 dark:text-slate-100">
                Valor do Saque (R$):
              </label>
              <span className="text-[11px] text-slate-500">
                Valor mínimo: <strong>R$ {minPayout.toFixed(2).replace('.', ',')}</strong>
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 text-xs font-bold">R$</span>
              <input
                type="number"
                step="0.01"
                min={minPayout}
                max={availableBalance}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="0,00"
                required
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden"
              />
            </div>
          </div>

          {/* Tipo e Chave PIX */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 sm:col-span-1">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Tipo de Chave:
              </label>
              <select
                value={pixKeyType}
                onChange={(e) => setPixKeyType(e.target.value as PixKeyType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="email">Email</option>
                <option value="cpf">CPF</option>
                <option value="cnpj">CNPJ</option>
                <option value="phone">Telefone</option>
                <option value="random">Aleatória</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Chave PIX de Destino:
              </label>
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                placeholder="Informe sua chave PIX exata"
                required
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          {/* Dados Bancários Opcionais */}
          <details className="group rounded-2xl border border-slate-200 dark:border-slate-800 p-3 text-xs">
            <summary className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-slate-500" />
                Dados Bancários Adicionais (Opcional)
              </span>
              <span className="text-[10px] text-slate-400 group-open:rotate-180 transition">▼</span>
            </summary>
            <div className="pt-3 grid grid-cols-3 gap-2">
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Banco (ex: Nubank, Itaú)"
                className="col-span-3 sm:col-span-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="text"
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder="Agência"
                className="col-span-3 sm:col-span-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="text"
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                placeholder="Conta com Dígito"
                className="col-span-3 sm:col-span-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
              />
            </div>
          </details>

          {/* Aviso de Segurança Mandatório */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2 leading-relaxed">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              <strong>Aprovação Manual Mandatória:</strong> Todo pagamento de repasse é verificado e auditado manualmente pela administração antes da liquidação financeira — pagamentos automáticos são desativados por segurança contra fraudes.
            </span>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="ghost" size="md" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              isLoading={loading}
              disabled={availableBalance < minPayout}
              leftIcon={<ArrowUpRight className="w-4 h-4" />}
            >
              Confirmar Solicitação de Saque
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
