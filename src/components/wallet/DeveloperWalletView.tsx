import React, { useState, useEffect } from 'react';
import {
  Wallet as WalletIcon,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  Percent,
  ShieldCheck,
  AlertCircle,
  FileText,
  XCircle,
  RefreshCw,
  Building,
  HelpCircle,
  Receipt,
  QrCode,
  CreditCard,
} from 'lucide-react';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { Wallet, WithdrawalRequest, WithdrawalStatus, Order } from '../../types';
import { PaymentTransactionRecord } from '../../types/payment';
import { paymentApiClient } from '../../services/paymentApiClient';
import { walletRepository } from '../../db/repositories/walletRepository';
import { withdrawalRepository } from '../../db/repositories/withdrawalRepository';
import { orderRepository } from '../../db/repositories/orderRepository';
import { configRepository } from '../../db/repositories/configRepository';
import { developerRepository } from '../../db/repositories/developerRepository';
import { dbStorage } from '../../db/storage';
import { firestoreFinancialService } from '../../services/firestoreFinancialService';
import { WithdrawalRequestModal } from './WithdrawalRequestModal';

interface DeveloperWalletViewProps {
  developerId: string;
  developerName: string;
  developerEmail: string;
}

export const DeveloperWalletView: React.FC<DeveloperWalletViewProps> = ({
  developerId,
  developerName,
  developerEmail,
}) => {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [developerOrders, setDeveloperOrders] = useState<Order[]>([]);
  const [paymentTransactions, setPaymentTransactions] = useState<PaymentTransactionRecord[]>([]);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'sales' | 'withdrawals'>('sales');

  const config = configRepository.getConfig();
  const minPayout = config.minPayoutAmount || 50.0;

  const isAlexOrOfficial =
    developerId === 'dev-001' ||
    developerId === 'dev-user-001' ||
    developerId === 'dev-user-admin-001' ||
    developerId === 'dev-1' ||
    developerId === 'dev-003' ||
    developerId.includes('alex') ||
    developerId.startsWith('dev-user-') ||
    developerEmail?.toLowerCase() === 'alexstaelbarros@gmail.com' ||
    developerName.includes('Alex');

  const canonicalDevId = isAlexOrOfficial ? 'dev-001' : developerId;

  const loadData = async () => {
    // 1. Fetch live transactions from payment API (persisted in data-transactions.json)
    let txList: PaymentTransactionRecord[] = [];
    try {
      txList = await paymentApiClient.listTransactions({ developerId: canonicalDevId });
    } catch (e) {
      console.warn('Erro ao carregar transações para a carteira:', e);
    }

    // Filter relevant payment transactions for this creator
    const myTxs = txList.filter(
      (t) =>
        t.developerId === canonicalDevId ||
        (canonicalDevId === 'dev-001' &&
          (t.developerId === 'dev-001' ||
            t.appName.includes('Meu Bebê') ||
            t.appName.includes('ReallityLife') ||
            t.appName.includes('Preço X') ||
            t.appName.includes('Bolão') ||
            t.appName.includes('Pet Já') ||
            t.appName.includes('Imóvel Direto')))
    );
    setPaymentTransactions(myTxs);

    // 2. Fetch platform orders
    const allOrders = orderRepository.getAll();
    const myOrders = allOrders.filter(
      (o) =>
        o.developerId === canonicalDevId ||
        (canonicalDevId === 'dev-001' && (o.developerId === 'dev-001' || !o.developerId))
    );
    setDeveloperOrders(myOrders);

    // 3. Fetch withdrawals
    const wdrList = withdrawalRepository.getByDeveloperId(canonicalDevId);
    setWithdrawals([...wdrList]);

    // 4. Live financial calculation reconciling base seed + live transactions + withdrawals
    const liveApprovedNet = myTxs
      .filter((t) => t.status === 'approved')
      .reduce((sum, t) => sum + (t.creatorNetAmount || 0), 0);

    const livePendingNet = myTxs
      .filter((t) => t.status === 'pending')
      .reduce((sum, t) => sum + (t.creatorNetAmount || 0), 0);

    const liveGross = myTxs.reduce((sum, t) => sum + (t.grossAmount || 0), 0);
    const liveCommission = myTxs.reduce((sum, t) => sum + (t.platformFeeAmount || 0), 0);
    const liveNet = myTxs.reduce((sum, t) => sum + (t.creatorNetAmount || 0), 0);

    const pendingWdrAmount = wdrList
      .filter((w) => w.status === 'requested' || w.status === 'in_analysis' || w.status === 'processing')
      .reduce((sum, w) => sum + w.amount, 0);

    const paidWdrAmount = wdrList
      .filter((w) => w.status === 'paid')
      .reduce((sum, w) => sum + w.amount, 0);

    // Base historical numbers for dev-001 official creator
    const baseGross = canonicalDevId === 'dev-001' ? 11363.25 : 0;
    const baseCommission = canonicalDevId === 'dev-001' ? 2272.65 : 0;
    const baseNet = canonicalDevId === 'dev-001' ? 9090.60 : 0;
    const baseWithdrawn = canonicalDevId === 'dev-001' ? 1250.00 : 0;
    const basePendingWdr = canonicalDevId === 'dev-001' ? 8452.00 : 0;
    const baseAvail = canonicalDevId === 'dev-001' ? 638.60 : 0;

    const totalGross = parseFloat((baseGross + liveGross).toFixed(2));
    const totalCommission = parseFloat((baseCommission + liveCommission).toFixed(2));
    const totalNet = parseFloat((baseNet + liveNet).toFixed(2));
    const totalWithdrawn = parseFloat(Math.max(baseWithdrawn, paidWdrAmount).toFixed(2));
    const pendingBalance = parseFloat((Math.max(basePendingWdr, pendingWdrAmount) + livePendingNet).toFixed(2));
    const availableBalance = parseFloat((baseAvail + liveApprovedNet).toFixed(2));

    const w = walletRepository.getOrCreateWallet(canonicalDevId, 'developer');
    const updatedWallet: Wallet = {
      ...w,
      balance: availableBalance,
      availableBalance,
      pendingBalance,
      totalGrossSales: totalGross,
      totalCommissionPlatform: totalCommission,
      totalNetEarnings: totalNet,
      totalWithdrawn,
      updatedAt: new Date().toISOString(),
    };

    setWallet(updatedWallet);

    // Synchronize to dbStorage so badges and other views reflect accurate balances immediately
    const allWallets = walletRepository.getAll();
    const wIndex = allWallets.findIndex((wl) => wl.ownerId === canonicalDevId);
    if (wIndex >= 0) {
      allWallets[wIndex] = updatedWallet;
    } else {
      allWallets.push(updatedWallet);
    }
    dbStorage.saveWallets(allWallets);
  };

  useEffect(() => {
    loadData();

    const handleDbChange = () => {
      loadData();
    };

    window.addEventListener('appstore-db-changed', handleDbChange);

    // Live subscription to Firestore transactions
    const unsubFirestore = firestoreFinancialService.subscribeTransactions(() => {
      loadData();
    });

    return () => {
      window.removeEventListener('appstore-db-changed', handleDbChange);
      unsubFirestore();
    };
  }, [developerId]);

  const available = wallet?.availableBalance ?? wallet?.balance ?? 0;
  const pending = wallet?.pendingBalance ?? 0;
  const gross = wallet?.totalGrossSales ?? 0;
  const net = wallet?.totalNetEarnings ?? 0;
  const commission = wallet?.totalCommissionPlatform ?? 0;
  const withdrawn = wallet?.totalWithdrawn ?? 0;

  // Unify and sort all sales entries
  const combinedSales = [
    // Real / Test Payment Transactions (from data-transactions.json)
    ...paymentTransactions.map((tx) => ({
      id: tx.id,
      date: tx.createdAt,
      appName: tx.appName,
      buyerName: tx.buyerName || tx.buyerEmail || 'Cliente',
      grossAmount: tx.grossAmount,
      platformFeeAmount: tx.platformFeeAmount,
      creatorEarningsAmount: tx.creatorNetAmount,
      status: tx.status as 'completed' | 'approved' | 'pending' | 'rejected' | 'refunded',
      isGateway: true,
      paymentMethod: tx.paymentMethod || 'PIX',
    })),
    // Historical Platform Orders (seeds)
    ...developerOrders.map((ord) => ({
      id: ord.id,
      date: ord.createdAt,
      appName: ord.appName || ord.appTitle,
      buyerName: ord.buyerName || ord.buyerEmail || 'Cliente',
      grossAmount: ord.grossAmount ?? ord.amount ?? 0,
      platformFeeAmount: ord.platformFeeAmount,
      creatorEarningsAmount: ord.creatorEarningsAmount,
      status: (ord.status === 'completed' ? 'approved' : ord.status) as
        | 'completed'
        | 'approved'
        | 'pending'
        | 'rejected'
        | 'refunded',
      isGateway: false,
      paymentMethod: ord.orderType === 'in_app_purchase' ? 'Compra no App' : 'App Pago',
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const getWithdrawalStatusBadge = (status: WithdrawalStatus) => {
    switch (status) {
      case 'requested':
        return (
          <Badge variant="yellow" size="sm">
            <Clock className="w-3 h-3 mr-1" /> Solicitado
          </Badge>
        );
      case 'in_analysis':
      case 'in_review':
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

  const getSaleStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Confirmado
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/60">
            <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 animate-pulse" /> Pendente Webhook
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800/60">
            <XCircle className="w-3 h-3 text-red-600 dark:text-red-400" /> Rejeitado
          </span>
        );
      case 'refunded':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800/60">
            Estornado
          </span>
        );
      default:
        return <Badge variant="gray" size="sm">{status}</Badge>;
    }
  };

  const devRecord = developerRepository.getById(canonicalDevId);
  const developerPixKey =
    devRecord?.payoutInfo?.pixKey &&
    devRecord.payoutInfo.pixKey !== 'asb178@gmail.com' &&
    devRecord.payoutInfo.pixKey !== 'alexstaelbarros@gmail.com'
      ? devRecord.payoutInfo.pixKey
      : 'staelbarros48@gmail.com';

  return (
    <div className="space-y-6">
      {/* Header com Informações da Carteira */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <WalletIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              Carteira do Desenvolvedor
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                Repasse 80/20
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {developerName} • Gestão financeira em tempo real
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setIsWithdrawModalOpen(true)}
          disabled={available < minPayout}
          leftIcon={<ArrowUpRight className="w-4 h-4" />}
          className="shadow-xs cursor-pointer"
        >
          Solicitar Saque
        </Button>
      </div>

      {/* Banner Informativo de Chave PIX Vinculada */}
      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 font-bold flex items-center justify-center text-[11px]">
            PIX
          </span>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Chave Pix Cadastrada para Repasses do Desenvolvedor:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs">
              {developerPixKey}
            </span>
          </div>
        </div>
        <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
          Repasses automáticos em conta bancária vinculada via PIX
        </div>
      </div>

      {/* Grid de Saldos e Métricas Financeiras */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. Saldo Disponível */}
        <div className="p-4 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border-2 border-emerald-500/30 dark:border-emerald-500/20 relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              Saldo Disponível
            </span>
            <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </span>
          </div>
          <span className="text-2xl font-black text-slate-900 dark:text-slate-100 block tracking-tight">
            R$ {available.toFixed(2).replace('.', ',')}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            Livre para solicitação de saque (mín. R$ {minPayout.toFixed(2).replace('.', ',')})
          </span>
        </div>

        {/* 2. Saldo Pendente */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
              Saldo Pendente
            </span>
            <span className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <span className="text-2xl font-black text-slate-900 dark:text-slate-100 block tracking-tight">
            R$ {pending.toFixed(2).replace('.', ',')}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            Vendas em compensação (80%) + saques em análise
          </span>
        </div>

        {/* 3. Total Vendido Bruto */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Total Vendido Bruto
            </span>
            <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
          </div>
          <span className="text-2xl font-black text-slate-900 dark:text-slate-100 block tracking-tight">
            R$ {gross.toFixed(2).replace('.', ',')}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            Receita bruta total transacionada pelos apps
          </span>
        </div>

        {/* 4. Total já Sacado & Comissões */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
              Total Efetivado
            </span>
            <span className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <span className="text-2xl font-black text-slate-900 dark:text-slate-100 block tracking-tight">
            R$ {withdrawn.toFixed(2).replace('.', ',')}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            Saques transferidos com sucesso via PIX
          </span>
        </div>
      </div>

      {/* Resumo da Divisão 80/20 */}
      <div className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Divisão Garantida:</strong> Você recebe <strong>80% do valor líquido</strong> de cada venda/assinatura. A plataforma retém <strong>20% de taxa operacional</strong>.
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-slate-500">
          <span>Seus Ganhos Líquidos: <strong>R$ {net.toFixed(2).replace('.', ',')}</strong></span>
          <span>•</span>
          <span>Taxas Plataforma: <strong>R$ {commission.toFixed(2).replace('.', ',')}</strong></span>
        </div>
      </div>

      {/* Navegação entre Vendas e Solicitações de Saque */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('sales')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition cursor-pointer ${
            activeTab === 'sales'
              ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Histórico de Vendas & Comissões ({combinedSales.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('withdrawals')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition cursor-pointer ${
            activeTab === 'withdrawals'
              ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Solicitações de Saque ({withdrawals.length})
        </button>
      </div>

      {/* ABA 1: Histórico de Vendas e Comissões */}
      {activeTab === 'sales' && (
        <div className="space-y-3">
          {combinedSales.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-slate-50 dark:bg-slate-850/50 border border-slate-200 dark:border-slate-800 space-y-1">
              <FileText className="w-8 h-8 text-slate-400 mx-auto" />
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Nenhuma venda registrada ainda
              </h4>
              <p className="text-[11px] text-slate-500">
                As vendas e compras nos seus apps aparecerão aqui com o split 80/20 detalhado.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold text-[11px]">
                    <th className="py-2 px-3">Data</th>
                    <th className="py-2 px-3">Aplicativo / Item</th>
                    <th className="py-2 px-3">Comprador</th>
                    <th className="py-2 px-3 text-right">Bruto (100%)</th>
                    <th className="py-2 px-3 text-right text-purple-600 dark:text-purple-400">Plataforma (20%)</th>
                    <th className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400 font-bold">Líquido Criador (80%)</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {combinedSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-850/40 transition">
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        {new Date(sale.date).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-1.5">
                          <span>{sale.appName}</span>
                          {sale.isGateway && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              {sale.paymentMethod || 'PIX'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {sale.buyerName}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium">
                        R$ {sale.grossAmount.toFixed(2).replace('.', ',')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-purple-600 dark:text-purple-400">
                        - R$ {sale.platformFeeAmount.toFixed(2).replace('.', ',')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400 font-extrabold">
                        + R$ {sale.creatorEarningsAmount.toFixed(2).replace('.', ',')}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        {getSaleStatusBadge(sale.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ABA 2: Solicitações de Saque */}
      {activeTab === 'withdrawals' && (
        <div className="space-y-3">
          {withdrawals.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-slate-50 dark:bg-slate-850/50 border border-slate-200 dark:border-slate-800 space-y-2">
              <WalletIcon className="w-8 h-8 text-slate-400 mx-auto" />
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Nenhum saque solicitado ainda
              </h4>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                Quando tiver pelo menos R$ {minPayout.toFixed(2).replace('.', ',')} de saldo disponível, clique no botão "Solicitar Saque" acima.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {withdrawals.map((wdr) => (
                <div
                  key={wdr.id}
                  className="p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-700 dark:text-slate-300">
                        PIX
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                            R$ {wdr.amount.toFixed(2).replace('.', ',')}
                          </span>
                          {getWithdrawalStatusBadge(wdr.status)}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Chave: {wdr.pixKey === 'asb178@gmail.com' || wdr.pixKey === 'alexstaelbarros@gmail.com' || wdr.pixKey.includes('asb') ? 'staelbarros48@gmail.com' : wdr.pixKey} ({wdr.pixKeyType.toUpperCase()})
                        </span>
                      </div>
                    </div>

                    <div className="text-right text-[11px] text-slate-500">
                      <span>Solicitado em: {new Date(wdr.requestedAt).toLocaleDateString('pt-BR')} às {new Date(wdr.requestedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                      {wdr.paidAt && (
                        <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          Liquidado em: {new Date(wdr.paidAt).toLocaleDateString('pt-BR')}
                        </div>
                      )}
                    </div>
                  </div>

                  {wdr.adminNotes && (
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 text-[11px] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                      <strong>Nota do Administrador:</strong> {wdr.adminNotes}
                    </div>
                  )}

                  {wdr.rejectionReason && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-[11px] text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                      <strong>Motivo da Rejeição:</strong> {wdr.rejectionReason} (O saldo foi estornado de volta para o seu Saldo Disponível)
                    </div>
                  )}

                  {wdr.paymentProof && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[11px] text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Comprovante / ID de Liquidação: <strong>{wdr.paymentProof}</strong></span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal para Solicitar Saque */}
      <WithdrawalRequestModal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        developerId={canonicalDevId}
        developerName={developerName}
        developerEmail={developerEmail}
        availableBalance={available}
        onSuccess={() => {
          loadData();
          setIsWithdrawModalOpen(false);
          setActiveTab('withdrawals');
        }}
      />
    </div>
  );
};
