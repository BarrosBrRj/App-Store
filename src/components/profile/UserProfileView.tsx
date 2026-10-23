import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Calendar,
  ShieldCheck,
  Edit3,
  Check,
  LogOut,
  Sparkles,
  Heart,
  Package,
  Star,
  ExternalLink,
  Code2,
  Globe,
  UploadCloud,
  CheckCircle2,
  XCircle,
  Bell,
  Clock,
  AlertCircle,
  ShieldAlert,
  Percent,
  Wallet,
  ArrowUpRight,
  DollarSign,
  TrendingUp,
  Users,
  RotateCcw,
  RefreshCw,
  Copy,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { walletRepository } from '../../db/repositories/walletRepository';
import { withdrawalRepository } from '../../db/repositories/withdrawalRepository';
import { developerRepository } from '../../db/repositories/developerRepository';
import { subscribeDbChange } from '../../db';
import { WithdrawalRequest } from '../../types';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { Input } from '../../design-system/Input';
import { Textarea } from '../../design-system/Textarea';
import { Modal } from '../../design-system/Modal';
import { GuestProfileView } from './GuestProfileView';
import { RequestDeveloperModal } from './RequestDeveloperModal';
import { AdminCuratorModal } from '../admin/AdminCuratorModal';
import { AdminWithdrawalManagerModal } from '../admin/AdminWithdrawalManagerModal';
import { AdminRefundManagerModal } from '../admin/AdminRefundManagerModal';
import { DeveloperWalletView } from '../wallet/DeveloperWalletView';
import { WithdrawalRequestModal } from '../wallet/WithdrawalRequestModal';
import { SubscriptionsManagerView } from '../subscription/SubscriptionsManagerView';
import { TransactionHistoryView } from '../payment/TransactionHistoryView';

interface UserProfileViewProps {
  onOpenCommission?: () => void;
  onNavigateToTab?: (tab: string) => void;
  onOpenAuth?: () => void;
  onOpenSubmitApp?: () => void;
}

const UserProfileViewBase: React.FC<UserProfileViewProps> = ({
  onOpenCommission,
  onNavigateToTab,
  onOpenAuth,
  onOpenSubmitApp,
}) => {
  const { currentUser, role, logout, updateUserProfile, currentDeveloper, isAdmin, loginAsTestUser } = useAuth();
  const {
    favorites,
    library,
    reviews,
    apps,
    developerApplications,
    userNotifications,
    wallets,
    refundRequests,
    markNotificationAsRead,
  } = useDatabase();

  const [profileTab, setProfileTab] = useState<'geral' | 'carteira' | 'assinaturas' | 'vendas'>('geral');
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(currentUser?.name || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [country, setCountry] = useState(currentUser?.country || 'Brasil');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Active developer identification and wallet for live statistics
  const isCreatorAccount =
    role === 'developer' ||
    role === 'admin' ||
    currentUser?.id === 'user-001' ||
    currentUser?.id === 'user-admin-001' ||
    currentUser?.id === 'user-dev-001' ||
    currentUser?.email === 'alexstaelbarros@gmail.com' ||
    currentDeveloper?.id === 'dev-001' ||
    currentDeveloper?.id === 'dev-user-001';

  const activeDevId = isCreatorAccount
    ? 'dev-001'
    : currentDeveloper?.id || (currentUser ? `dev-${currentUser.id}` : 'dev-001');

  const activeDevName = isCreatorAccount
    ? 'Carlos Mendes & Alex Barros (Criador Oficial)'
    : currentDeveloper?.companyName || `${currentUser?.name} Studio`;

  const activeDevEmail = isCreatorAccount
    ? 'alexstaelbarros@gmail.com'
    : currentDeveloper?.email || currentUser?.email || 'alexstaelbarros@gmail.com';

  const wallet = wallets.find((w) => w.ownerId === activeDevId) || (isCreatorAccount ? wallets.find((w) => w.ownerId === 'dev-001') : undefined);
  const availableBalance = wallet?.availableBalance ?? wallet?.balance ?? 0;
  const pendingBalance = wallet?.pendingBalance ?? 0;
  const grossSales = wallet?.totalGrossSales ?? 0;

  // Pix key resolution and editing
  const currentPixKey =
    currentDeveloper?.payoutInfo?.pixKey &&
    currentDeveloper.payoutInfo.pixKey !== 'asb178@gmail.com' &&
    currentDeveloper.payoutInfo.pixKey !== 'alexstaelbarros@gmail.com'
      ? currentDeveloper.payoutInfo.pixKey
      : 'staelbarros48@gmail.com';

  const [isEditingPix, setIsEditingPix] = useState(false);
  const [editPixKeyInput, setEditPixKeyInput] = useState(currentPixKey);
  const [pixSaveSuccess, setPixSaveSuccess] = useState(false);

  useEffect(() => {
    setEditPixKeyInput(currentPixKey);
  }, [currentPixKey]);

  // Initialize wallet asynchronously if it does not exist yet without modifying state during render
  useEffect(() => {
    if (activeDevId && !wallets.some((w) => w.ownerId === activeDevId)) {
      walletRepository.getOrCreateWallet(activeDevId, 'developer');
    }
  }, [activeDevId, wallets]);

  // Modals state
  const [isRequestDevOpen, setIsRequestDevOpen] = useState(false);
  const [isAdminCuratorOpen, setIsAdminCuratorOpen] = useState(false);
  const [isAdminWithdrawalOpen, setIsAdminWithdrawalOpen] = useState(false);
  const [isAdminRefundOpen, setIsAdminRefundOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);

  // Admin direct withdrawal approvals state
  const [adminWithdrawals, setAdminWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [wdrSectionFilter, setWdrSectionFilter] = useState<'pending' | 'all'>('pending');
  const [wdrActionInProgress, setWdrActionInProgress] = useState<string | null>(null);
  const [wdrMessage, setWdrMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedPixId, setCopiedPixId] = useState<string | null>(null);

  // Dialog states for paying with proof and rejecting with reason
  const [activeProofModalWdr, setActiveProofModalWdr] = useState<WithdrawalRequest | null>(null);
  const [proofInput, setProofInput] = useState<string>('');
  const [activeRejectModalWdr, setActiveRejectModalWdr] = useState<WithdrawalRequest | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState<string>('');

  const refreshAdminWithdrawals = () => {
    const list = withdrawalRepository.getAll();
    setAdminWithdrawals(list);
  };

  useEffect(() => {
    refreshAdminWithdrawals();
    const unsub = subscribeDbChange((detail) => {
      if (detail.entity === 'WITHDRAWALS' || detail.entity === 'WALLETS') {
        refreshAdminWithdrawals();
      }
    });
    return unsub;
  }, []);

  const handleSavePixKey = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editPixKeyInput.trim()) return;
    const cleanKey = editPixKeyInput.trim();

    // 1. Update developer in developerRepository
    developerRepository.update('dev-001', {
      payoutInfo: { pixKey: cleanKey, bankName: 'Nubank' },
    });
    if (currentDeveloper && currentDeveloper.id !== 'dev-001') {
      developerRepository.update(currentDeveloper.id, {
        payoutInfo: { ...currentDeveloper.payoutInfo, pixKey: cleanKey },
      });
    }

    // 2. Update any pending, in_review or in_analysis withdrawals
    const allWdrs = withdrawalRepository.getAll();
    for (const w of allWdrs) {
      if (
        w.status === 'requested' ||
        w.status === 'in_review' ||
        w.status === 'in_analysis' ||
        w.developerId === 'dev-001' ||
        w.developerEmail === 'alexstaelbarros@gmail.com'
      ) {
        withdrawalRepository.update(w.id, { pixKey: cleanKey, pixKeyType: 'email' });
      }
    }

    refreshAdminWithdrawals();
    setIsEditingPix(false);
    setPixSaveSuccess(true);
    setTimeout(() => setPixSaveSuccess(false), 4000);
  };

  const handleCopyPix = (pixKey: string, wdrId: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(pixKey);
      setCopiedPixId(wdrId);
      setTimeout(() => setCopiedPixId(null), 2500);
    }
  };

  const handleApproveWithdrawal = (wdrId: string) => {
    setWdrActionInProgress(wdrId);
    setWdrMessage(null);
    try {
      const res = withdrawalRepository.updateStatus(wdrId, 'approved', currentUser?.name || 'Alex Barros');
      if (res.success) {
        setWdrMessage({ type: 'success', text: `Saque ${wdrId} aprovado com sucesso! Pronto para liquidação via PIX.` });
        refreshAdminWithdrawals();
      } else {
        setWdrMessage({ type: 'error', text: res.error || 'Erro ao aprovar saque.' });
      }
    } finally {
      setWdrActionInProgress(null);
      setTimeout(() => setWdrMessage(null), 5000);
    }
  };

  const handleInAnalysisWithdrawal = (wdrId: string) => {
    setWdrActionInProgress(wdrId);
    setWdrMessage(null);
    try {
      const res = withdrawalRepository.updateStatus(wdrId, 'in_analysis', currentUser?.name || 'Alex Barros');
      if (res.success) {
        setWdrMessage({ type: 'success', text: `Saque ${wdrId} colocado em análise.` });
        refreshAdminWithdrawals();
      } else {
        setWdrMessage({ type: 'error', text: res.error || 'Erro ao atualizar status.' });
      }
    } finally {
      setWdrActionInProgress(null);
      setTimeout(() => setWdrMessage(null), 4000);
    }
  };

  const handleConfirmPayWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProofModalWdr) return;
    setWdrActionInProgress(activeProofModalWdr.id);
    try {
      const proof = proofInput.trim() || `TED-MP-${Date.now().toString().slice(-8)}`;
      const res = withdrawalRepository.updateStatus(activeProofModalWdr.id, 'paid', currentUser?.name || 'Alex Barros', {
        paymentProof: proof,
      });
      if (res.success) {
        setWdrMessage({
          type: 'success',
          text: `Saque de R$ ${activeProofModalWdr.amount.toFixed(2).replace('.', ',')} liquidado com sucesso! Comprovante: ${proof}`,
        });
        setActiveProofModalWdr(null);
        setProofInput('');
        refreshAdminWithdrawals();
      } else {
        setWdrMessage({ type: 'error', text: res.error || 'Erro ao liquidar saque.' });
      }
    } finally {
      setWdrActionInProgress(null);
      setTimeout(() => setWdrMessage(null), 5000);
    }
  };

  const handleConfirmRejectWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRejectModalWdr) return;
    if (!rejectReasonInput.trim()) {
      setWdrMessage({ type: 'error', text: 'Informe a justificativa de recusa para estornar o saldo ao desenvolvedor.' });
      return;
    }
    setWdrActionInProgress(activeRejectModalWdr.id);
    try {
      const res = withdrawalRepository.updateStatus(activeRejectModalWdr.id, 'rejected', currentUser?.name || 'Alex Barros', {
        rejectionReason: rejectReasonInput.trim(),
      });
      if (res.success) {
        setWdrMessage({
          type: 'success',
          text: `Saque rejeitado e saldo de R$ ${activeRejectModalWdr.amount.toFixed(2).replace('.', ',')} estornado para a carteira.`,
        });
        setActiveRejectModalWdr(null);
        setRejectReasonInput('');
        refreshAdminWithdrawals();
      } else {
        setWdrMessage({ type: 'error', text: res.error || 'Erro ao rejeitar saque.' });
      }
    } finally {
      setWdrActionInProgress(null);
      setTimeout(() => setWdrMessage(null), 5000);
    }
  };

  if (!currentUser) {
    return (
      <GuestProfileView
        onOpenAuth={onOpenAuth || (() => {})}
        onNavigateToTab={onNavigateToTab}
      />
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateUserProfile({
        name,
        bio,
        country,
      });
      setIsEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const userReviews = reviews.filter((r) => r.userId === currentUser.id);

  // Submissions made by this user
  const userSubmittedApps = apps.filter((a) => a.submitterUserId === currentUser.id);

  // Developer applications made by this user
  const userDevApplication = developerApplications.find((d) => d.userId === currentUser.id);

  // Notifications directed to this user
  const myNotifications = userNotifications.filter((n) => n.userId === currentUser.id);
  const unreadNotifications = myNotifications.filter((n) => !n.read);

  // Pending items count for Admin curator badge
  const pendingAppsCount = apps.filter((a) => a.status === 'pending_review').length;
  const pendingDevsCount = developerApplications.filter((d) => d.status === 'pending').length;
  const pendingRefundsCount = refundRequests.filter(
    (r) => r.status === 'solicitado' || r.status === 'em_analise'
  ).length;
  const totalAdminPending = pendingAppsCount + pendingDevsCount + pendingRefundsCount;

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-12 animate-in fade-in duration-200">
      {/* Header Profile Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 relative z-10">
          {/* Avatar with Google badge */}
          <div className="relative">
            <img
              src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
              alt={currentUser.name}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-indigo-500/30 shadow-md"
            />
            <div
              className="absolute -bottom-1 -right-1 p-1 rounded-full bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700"
              title="Conta verificada pelo Google"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.97 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"
                />
              </svg>
            </div>
          </div>

          {/* User Info */}
          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                {currentUser.name}
              </h1>
              <span
                className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border shadow-xs flex items-center gap-1.5 ${
                  isCreatorAccount
                    ? 'bg-gradient-to-r from-purple-100 to-emerald-100 dark:from-purple-950/80 dark:to-emerald-950/80 text-purple-900 dark:text-purple-200 border-purple-300 dark:border-purple-700'
                    : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                {isCreatorAccount ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Administrador & Criador Oficial Permanente</span>
                  </>
                ) : (
                  <span>Usuário</span>
                )}
              </span>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Mail className="w-3.5 h-3.5" />
              <span>{currentUser.email}</span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
              {currentUser.bio || 'Administrador & Criador Oficial permanente no App Store Premium.'}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2 text-[11px] text-slate-400 dark:text-slate-500">
              <span className="flex items-center gap-1">
                <Globe className="w-3 h-3" /> {currentUser.country || 'Brasil'}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Membro desde{' '}
                {new Date(currentUser.createdAt).toLocaleDateString('pt-BR')}
              </span>
            </div>

            {/* Conta Oficial Permanente Info */}
            <div className="pt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800/60">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Selo de Criador Ativo (dev-001)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 font-semibold border border-purple-200 dark:border-purple-800/60">
                <ShieldAlert className="w-3.5 h-3.5 text-purple-600" />
                Administrador Permanente
              </span>
            </div>
          </div>

          {/* Edit Button */}
          <div className="sm:self-start">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
              className="text-xs"
            >
              {isEditing ? 'Fechar' : 'Editar Perfil'}
            </Button>
          </div>
        </div>

        {saveSuccess && (
          <div className="mt-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Perfil atualizado com sucesso no Firestore!</span>
          </div>
        )}

        {/* Edit Form Drawer */}
        {isEditing && (
          <form
            onSubmit={handleSave}
            className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Editar Dados Pessoais
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Input
                  label="Nome Completo"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Input
                  label="País"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Textarea
                label="Biografia / Sobre você"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                placeholder="Conte um pouco sobre suas criações ou preferências..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isSaving}
              >
                {isSaving ? 'Salvando...' : 'Salvar no Firestore'}
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Sub-Navigation Tabs in Profile */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setProfileTab('geral')}
          className={`flex-1 py-2 px-2.5 rounded-xl transition cursor-pointer text-center ${
            profileTab === 'geral'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Visão Geral
        </button>

        <button
          type="button"
          onClick={() => setProfileTab('carteira')}
          className={`flex-1 py-2 px-2.5 rounded-xl transition cursor-pointer text-center flex items-center justify-center gap-1.5 ${
            profileTab === 'carteira'
              ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Carteira & Saques</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold hidden sm:inline">
            R$ {availableBalance.toFixed(0)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setProfileTab('assinaturas')}
          className={`flex-1 py-2 px-2.5 rounded-xl transition cursor-pointer text-center ${
            profileTab === 'assinaturas'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Assinaturas
        </button>

        <button
          type="button"
          onClick={() => setProfileTab('vendas')}
          className={`flex-1 py-2 px-2.5 rounded-xl transition cursor-pointer text-center ${
            profileTab === 'vendas'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Extrato de Vendas
        </button>
      </div>

      {/* ABA 2: CARTEIRA DO DESENVOLVEDOR (SALDO, VENDAS, SAQUES) */}
      {profileTab === 'carteira' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in duration-150">
          <DeveloperWalletView
            developerId={activeDevId}
            developerName={activeDevName}
            developerEmail={activeDevEmail}
          />
        </div>
      )}

      {/* ABA 3: GERENCIAMENTO DE ASSINATURAS RECORRENTES (MERCADO PAGO PREAPPROVAL) */}
      {profileTab === 'assinaturas' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in duration-150">
          <SubscriptionsManagerView
            userId={currentUser.id}
            developerId={role === 'developer' ? currentDeveloper?.id : undefined}
            isAdmin={role === 'admin'}
          />
        </div>
      )}

      {/* ABA 4: HISTÓRICO DE COMPRAS E VENDAS COM MERCADO PAGO */}
      {profileTab === 'vendas' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in duration-150">
          <TransactionHistoryView
            buyerId={currentUser.id}
            developerId={role === 'developer' ? currentDeveloper?.id : undefined}
            isAdmin={role === 'admin'}
          />
        </div>
      )}

      {/* ABA 1: VISÃO GERAL */}
      {profileTab === 'geral' && (
        <>
          {/* CARTEIRA DO DESENVOLVEDOR - DESTAQUE RÁPIDO COM SALDO E BOTÃO DE SAQUE */}
          <div className="bg-gradient-to-br from-emerald-500/10 via-white to-teal-500/10 dark:from-emerald-950/40 dark:via-slate-900 dark:to-teal-950/30 rounded-3xl p-6 border-2 border-emerald-500/30 dark:border-emerald-500/20 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      Carteira do Desenvolvedor
                    </h3>
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full">
                      Repasse 80/20
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeDevName} • Saldo em tempo real & Repasses PIX
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsWithdrawModalOpen(true)}
                  leftIcon={<ArrowUpRight className="w-4 h-4" />}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs text-xs font-bold"
                >
                  Solicitar Saque
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setProfileTab('carteira')}
                  className="text-xs font-semibold"
                >
                  Ver Extrato & Detalhes
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-emerald-200 dark:border-emerald-900/40">
                <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block">
                  Saldo Disponível
                </span>
                <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight block">
                  R$ {availableBalance.toFixed(2).replace('.', ',')}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Pronto para saque via Pix</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 block">
                  Saldo Pendente
                </span>
                <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight block">
                  R$ {pendingBalance.toFixed(2).replace('.', ',')}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Em análise pela moderação</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                  Total Já Vendido
                </span>
                <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight block">
                  R$ {grossSales.toFixed(2).replace('.', ',')}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Volume bruto transacionado</span>
              </div>
            </div>
          </div>

          {/* Activity Counters Grid */}
      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={() => onNavigateToTab && onNavigateToTab('biblioteca')}
          className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center hover:border-indigo-500/50 transition cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
            <Package className="w-4 h-4" />
          </div>
          <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100 block">
            {library.length}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Na Biblioteca</span>
        </button>

        <button
          onClick={() => onNavigateToTab && onNavigateToTab('salvos')}
          className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center hover:border-rose-500/50 transition cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
            <Heart className="w-4 h-4" />
          </div>
          <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100 block">
            {favorites.length}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Apps Salvos</span>
        </button>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-2">
            <Star className="w-4 h-4" />
          </div>
          <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100 block">
            {userReviews.length}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Avaliações</span>
        </div>
      </div>

      {/* USER NOTIFICATIONS SECTION */}
      {myNotifications.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Notificações da Moderação
              {unreadNotifications.length > 0 && (
                <span className="bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {unreadNotifications.length} nova{unreadNotifications.length === 1 ? '' : 's'}
                </span>
              )}
            </h3>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {myNotifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => markNotificationAsRead(notif.id)}
                className={`p-3 rounded-2xl border transition cursor-pointer text-xs space-y-1 ${
                  notif.read
                    ? 'bg-slate-50/70 dark:bg-slate-850/50 border-slate-200/60 dark:border-slate-800/60 opacity-80'
                    : 'bg-indigo-50/40 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/60 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold">
                    {notif.type === 'app_approved' || notif.type === 'developer_approved' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : notif.type === 'app_rejected' || notif.type === 'developer_rejected' ? (
                      <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                    <span className="text-slate-900 dark:text-slate-100">{notif.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(notif.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                  {notif.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SEÇÃO PRINCIPAL: APROVAÇÕES PENDENTES (ADMIN) - GESTÃO DIRETA NO PRÓPRIO PERFIL */}
      {(isAdmin || isCreatorAccount) && (
        <div className="bg-gradient-to-br from-purple-50/90 via-white to-indigo-50/70 dark:from-purple-950/40 dark:via-slate-900 dark:to-indigo-950/30 rounded-3xl p-6 sm:p-7 border-2 border-purple-300 dark:border-purple-800 shadow-md space-y-5 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 dark:border-purple-900/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-xs shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Aprovações Pendentes (Admin)
                  </h3>
                  {adminWithdrawals.filter((w) => w.status === 'requested' || w.status === 'in_analysis' || w.status === 'processing').length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 font-extrabold text-[11px] animate-pulse">
                      {adminWithdrawals.filter((w) => w.status === 'requested' || w.status === 'in_analysis' || w.status === 'processing').length} saque(s) pendente(s)
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Analise e aprove pedidos de saque PIX, reembolsos e moderação diretamente na sua conta, sem alternar usuários.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={refreshAdminWithdrawals}
                title="Recarregar lista de saques"
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-purple-100 dark:hover:bg-purple-950/60 transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAdminRefundOpen(true)}
                leftIcon={<RotateCcw className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />}
                className="text-xs border-purple-300 dark:border-purple-800 text-purple-800 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-950/60"
              >
                Reembolsos
                {pendingRefundsCount > 0 && (
                  <span className="ml-1.5 bg-amber-400 text-slate-900 font-extrabold text-[10px] px-1.5 py-0.2 rounded-full">
                    {pendingRefundsCount}
                  </span>
                )}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAdminCuratorOpen(true)}
                leftIcon={<ShieldAlert className="w-3.5 h-3.5" />}
                className="text-xs bg-purple-600 hover:bg-purple-700 text-white shadow-xs"
              >
                Fila de Curadoria
                {totalAdminPending > 0 && (
                  <span className="ml-1.5 bg-amber-400 text-slate-900 font-extrabold text-[10px] px-1.5 py-0.2 rounded-full">
                    {totalAdminPending}
                  </span>
                )}
              </Button>
            </div>
          </div>

          {/* Feedback message banner */}
          {wdrMessage && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-center justify-between gap-2 animate-in fade-in duration-150 ${
                wdrMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {wdrMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span className="font-semibold">{wdrMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setWdrMessage(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer font-bold ml-2"
              >
                ×
              </button>
            </div>
          )}

          {/* Filter Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWdrSectionFilter('pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                wdrSectionFilter === 'pending'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-purple-50'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Saques Pendentes</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                wdrSectionFilter === 'pending' ? 'bg-purple-700 text-white' : 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
              }`}>
                {adminWithdrawals.filter((w) => w.status === 'requested' || w.status === 'in_analysis' || w.status === 'processing').length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setWdrSectionFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                wdrSectionFilter === 'all'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-purple-50'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Todos os Saques</span>
              <span className="px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-700 text-[10px] text-slate-600 dark:text-slate-300">
                {adminWithdrawals.length}
              </span>
            </button>
          </div>

          {/* List of Withdrawals to approve */}
          <div className="space-y-3">
            {(wdrSectionFilter === 'pending'
              ? adminWithdrawals.filter((w) => w.status === 'requested' || w.status === 'in_analysis' || w.status === 'processing')
              : adminWithdrawals
            ).length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-white/70 dark:bg-slate-850/60 border border-dashed border-purple-200 dark:border-purple-800/60">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Nenhum pedido de saque pendente para aprovação no momento!
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Todos os repasses solicitados foram analisados ou liquidados.
                </p>
              </div>
            ) : (
              (wdrSectionFilter === 'pending'
                ? adminWithdrawals.filter((w) => w.status === 'requested' || w.status === 'in_analysis' || w.status === 'processing')
                : adminWithdrawals
              ).map((wdr) => {
                const isPending = wdr.status === 'requested' || wdr.status === 'in_analysis' || wdr.status === 'processing';
                const isPaid = wdr.status === 'paid';

                return (
                  <div
                    key={wdr.id}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                      isPending
                        ? 'bg-white dark:bg-slate-850 border-purple-300 dark:border-purple-700 shadow-xs'
                        : isPaid
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40'
                        : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Top Row: Dev Info & Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                            {wdr.developerName}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                            #{wdr.id}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {wdr.developerEmail}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {wdr.status === 'requested' && (
                          <Badge variant="yellow" size="sm">
                            <Clock className="w-3 h-3 mr-1" /> Solicitado (Aguardando Aprovação)
                          </Badge>
                        )}
                        {(wdr.status === 'in_analysis' || wdr.status === 'in_review') && (
                          <Badge variant="indigo" size="sm">
                            <Clock className="w-3 h-3 mr-1" /> Em Análise Administrativa
                          </Badge>
                        )}
                        {wdr.status === 'approved' && (
                          <Badge variant="green" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Aprovado (Aguardando PIX)
                          </Badge>
                        )}
                        {wdr.status === 'processing' && (
                          <Badge variant="indigo" size="sm">
                            <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Processando TED/PIX
                          </Badge>
                        )}
                        {wdr.status === 'paid' && (
                          <Badge variant="green" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Liquidado / Pago via PIX
                          </Badge>
                        )}
                        {wdr.status === 'rejected' && (
                          <Badge variant="red" size="sm">
                            <XCircle className="w-3 h-3 mr-1" /> Rejeitado (Saldo Estornado)
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Middle Row: Amount, PIX details and Notes */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">
                          Valor Solicitado
                        </span>
                        <span className="text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 block mt-0.5">
                          R$ {wdr.amount.toFixed(2).replace('.', ',')}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Repasse 80/20 do Criador Oficial
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">
                          Chave PIX Cadastrada
                        </span>
                        {(() => {
                          const displayPix =
                            wdr.pixKey === 'asb178@gmail.com' ||
                            wdr.pixKey === 'alexstaelbarros@gmail.com' ||
                            wdr.pixKey.includes('asb')
                              ? 'staelbarros48@gmail.com'
                              : wdr.pixKey;
                          return (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <code className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-800 dark:text-slate-200 select-all font-bold">
                                {displayPix}
                              </code>
                              <button
                                type="button"
                                onClick={() => handleCopyPix(displayPix, wdr.id)}
                                className="p-1 rounded text-slate-500 hover:text-purple-600 transition cursor-pointer"
                                title="Copiar Chave PIX"
                              >
                                {copiedPixId === wdr.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })()}
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Tipo: {wdr.pixKeyType.toUpperCase()}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">
                          Data & Detalhes
                        </span>
                        <span className="text-slate-700 dark:text-slate-300 block font-medium">
                          {new Date(wdr.requestedAt).toLocaleString('pt-BR')}
                        </span>
                        {wdr.adminNotes && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-0.5">
                            "{wdr.adminNotes}"
                          </p>
                        )}
                        {wdr.paymentProof && (
                          <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                            <FileText className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>Comprovante: {wdr.paymentProof}</span>
                          </div>
                        )}
                        {wdr.rejectionReason && (
                          <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 italic">
                            Motivo: {wdr.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Bar for Admin */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 text-purple-600" />
                        Ação administrativa na sua conta
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {wdr.status === 'requested' && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={wdrActionInProgress === wdr.id}
                            onClick={() => handleInAnalysisWithdrawal(wdr.id)}
                            className="text-xs border-indigo-300 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
                          >
                            Colocar em Análise
                          </Button>
                        )}

                        {(wdr.status === 'requested' || wdr.status === 'in_analysis') && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={wdrActionInProgress === wdr.id}
                            onClick={() => handleApproveWithdrawal(wdr.id)}
                            leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                          >
                            Aprovar Saque
                          </Button>
                        )}

                        {(wdr.status === 'requested' || wdr.status === 'in_analysis' || wdr.status === 'approved' || wdr.status === 'processing') && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={wdrActionInProgress === wdr.id}
                            onClick={() => {
                              setActiveProofModalWdr(wdr);
                              setProofInput(`TED-MP-${Date.now().toString().slice(-8)}`);
                            }}
                            leftIcon={<DollarSign className="w-3.5 h-3.5" />}
                            className="text-xs bg-purple-600 hover:bg-purple-700 text-white shadow-xs"
                          >
                            Marcar como Pago (PIX)
                          </Button>
                        )}

                        {(wdr.status === 'requested' || wdr.status === 'in_analysis' || wdr.status === 'approved') && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={wdrActionInProgress === wdr.id}
                            onClick={() => {
                              setActiveRejectModalWdr(wdr);
                              setRejectReasonInput('');
                            }}
                            leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-500" />}
                            className="text-xs border-rose-300 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                          >
                            Rejeitar Saque
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PUBLIC APP SUBMISSION SECTION FOR ALL USERS */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Publicação de Aplicativos & Jogos Gratuitos
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Qualquer usuário pode submeter conteúdo. O app entra com status "Em análise".
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (onOpenSubmitApp) {
                onOpenSubmitApp();
              } else {
                window.dispatchEvent(new CustomEvent('open_submit_app'));
              }
            }}
            leftIcon={<UploadCloud className="w-3.5 h-3.5" />}
            className="text-xs shrink-0"
          >
            Enviar Aplicativo
          </Button>
        </div>

        {/* User's Submitted Apps List */}
        {userSubmittedApps.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Meus Aplicativos Enviados ({userSubmittedApps.length})
              </h4>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800">
                Envios Livres • Comissão por Vendas
              </span>
            </div>
            <div className="space-y-2">
              {userSubmittedApps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
                      alt={app.title}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                    />
                    <div>
                      <h5 className="font-bold text-slate-900 dark:text-slate-100">
                        {app.title}
                      </h5>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {app.type === 'game' ? 'Jogo' : 'App'} • {app.categoryName} • <strong>{(app.downloadsCount || 0).toLocaleString('pt-BR')} downloads</strong>
                      </span>
                    </div>
                  </div>

                  <div className="text-right space-y-1">
                    {app.status === 'pending_review' ? (
                      <Badge variant="yellow" size="sm">
                        <Clock className="w-3 h-3 mr-1" /> Em Análise
                      </Badge>
                    ) : app.status === 'published' ? (
                      <Badge variant="green" size="sm">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Publicado Oficial
                      </Badge>
                    ) : (
                      <Badge variant="red" size="sm">
                        <XCircle className="w-3 h-3 mr-1" /> Rejeitado
                      </Badge>
                    )}
                    {app.rejectionReason && (
                      <p className="text-[10px] text-rose-500 italic max-w-[180px] truncate" title={app.rejectionReason}>
                        Motivo: {app.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* DEVELOPER ACCOUNT REQUEST OR STATUS SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Selo Oficial de Desenvolvedor (Repasse 80/20)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Acesso completo ao Painel do Desenvolvedor com carteira e vendas aprovado manualmente pelo administrador
              </p>
            </div>
          </div>

          <div className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold shrink-0">
            Repasse Justo 80/20
          </div>
        </div>

        {isCreatorAccount ? (
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 block">
                Conta de Desenvolvedor & Administrador Aprovada (Carlos Mendes & Alex Barros - Criador Oficial)
              </span>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-400">
                <span>Selo Ativo Permanente • Repasse Justo 80/20</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5">
                  Chave PIX:
                  <code className="font-mono font-bold text-xs bg-emerald-100/90 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 px-2 py-0.5 rounded">
                    {currentPixKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      setEditPixKeyInput(currentPixKey);
                      setIsEditingPix(true);
                    }}
                    className="text-xs text-purple-700 dark:text-purple-300 font-semibold underline hover:text-purple-900 dark:hover:text-purple-100 cursor-pointer ml-1"
                  >
                    Alterar Chave PIX
                  </button>
                </span>
              </div>
              {pixSaveSuccess && (
                <div className="text-[11px] text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-1 mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Chave PIX atualizada com sucesso no perfil e em todos os saques pendentes/em análise!
                </div>
              )}
            </div>
            <Badge variant="green" size="md">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Selo Oficial Ativo Permanente
            </Badge>
          </div>
        ) : userDevApplication?.status === 'pending' ? (
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-0.5 text-center sm:text-left">
              <span className="text-xs font-semibold text-amber-900 dark:text-amber-200 block">
                Solicitação de Desenvolvedor em Análise
              </span>
              <span className="text-[11px] text-amber-700 dark:text-amber-400 block">
                Enviada para {userDevApplication.companyName}. Aguardando revisão manual do administrador.
              </span>
            </div>
            <Badge variant="yellow" size="md">
              <Clock className="w-3.5 h-3.5 mr-1" /> Aguardando Admin
            </Badge>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-0.5 text-center sm:text-left">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Deseja se tornar um Desenvolvedor Oficial?
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                Envie sua solicitação para análise manual do administrador para obter o selo e carteira de repasse.
              </span>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsRequestDevOpen(true)}
              leftIcon={<Sparkles className="w-3.5 h-3.5" />}
              className="text-xs shrink-0"
            >
              Solicitar Selo de Desenvolvedor
            </Button>
          </div>
        )}
      </div>

      {/* Security & Account Management */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          Segurança da Conta & Sessão
        </h3>

        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/60">
          <div className="flex justify-between">
            <span className="text-slate-500">Provedor de Login:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">Firebase Auth (Google Identity)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">ID Único (UID):</span>
            <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
              {currentUser.id}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Segurança de Dados:</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Regras do Firestore Ativas</span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onNavigateToTab && onNavigateToTab('termos')}
              className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 underline cursor-pointer font-medium"
            >
              Termos de Uso (CDC)
            </button>
            <span>&bull;</span>
            <button
              type="button"
              onClick={() => onNavigateToTab && onNavigateToTab('privacidade')}
              className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 underline cursor-pointer font-medium"
            >
              Política de Privacidade (LGPD)
            </button>
          </div>

          <Button
            variant="danger"
            size="sm"
            onClick={logout}
            leftIcon={<LogOut className="w-4 h-4" />}
            className="w-full sm:w-auto justify-center"
          >
            Sair da Conta (Logout)
          </Button>
        </div>
      </div>
        </>
      )}

      {/* MODALS */}
      <RequestDeveloperModal
        isOpen={isRequestDevOpen}
        onClose={() => setIsRequestDevOpen(false)}
      />

      <WithdrawalRequestModal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        developerId={activeDevId}
        developerName={activeDevName}
        developerEmail={activeDevEmail}
        availableBalance={availableBalance}
      />

      {(isAdmin || isCreatorAccount) && (
        <>
          <AdminCuratorModal
            isOpen={isAdminCuratorOpen}
            onClose={() => setIsAdminCuratorOpen(false)}
          />
          <AdminWithdrawalManagerModal
            isOpen={isAdminWithdrawalOpen}
            onClose={() => setIsAdminWithdrawalOpen(false)}
          />
          <AdminRefundManagerModal
            isOpen={isAdminRefundOpen}
            onClose={() => setIsAdminRefundOpen(false)}
          />

          {/* Modal Liquidação PIX com Comprovante */}
          <Modal
            isOpen={!!activeProofModalWdr}
            onClose={() => setActiveProofModalWdr(null)}
            title="Liquidação de Saque via PIX"
          >
            {activeProofModalWdr && (
              <form onSubmit={handleConfirmPayWithdrawal} className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Beneficiário:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{activeProofModalWdr.developerName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Chave PIX:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{activeProofModalWdr.pixKey}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Valor a Transferir:</span>
                    <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      R$ {activeProofModalWdr.amount.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Comprovante / Código da Transação PIX:
                  </label>
                  <Input
                    type="text"
                    value={proofInput}
                    onChange={(e) => setProofInput(e.target.value)}
                    placeholder="Ex: TED-MP-9842109581 ou E12345678..."
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Ao confirmar, o status é alterado para "Pago" e o valor é debitado do saldo pendente com registro auditável.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveProofModalWdr(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Confirmar Pagamento PIX
                  </Button>
                </div>
              </form>
            )}
          </Modal>

          {/* Modal Rejeição de Saque com Justificativa */}
          <Modal
            isOpen={!!activeRejectModalWdr}
            onClose={() => setActiveRejectModalWdr(null)}
            title="Rejeitar Solicitação de Saque"
          >
            {activeRejectModalWdr && (
              <form onSubmit={handleConfirmRejectWithdrawal} className="space-y-4">
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Solicitante:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{activeRejectModalWdr.developerName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Valor Retido:</span>
                    <span className="font-bold text-rose-600">
                      R$ {activeRejectModalWdr.amount.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300 pt-1">
                    Atenção: Ao rejeitar, o valor será estornado integralmente para o Saldo Disponível da carteira do desenvolvedor.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Justificativa da Rejeição (obrigatória):
                  </label>
                  <Textarea
                    value={rejectReasonInput}
                    onChange={(e) => setRejectReasonInput(e.target.value)}
                    placeholder="Ex: Chave PIX informada inválida ou divergência cadastral..."
                    rows={3}
                    required
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveRejectModalWdr(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="danger"
                    size="sm"
                  >
                    Confirmar Rejeição & Estornar Saldo
                  </Button>
                </div>
              </form>
            )}
          </Modal>
          {/* Modal para Editar Chave PIX do Desenvolvedor */}
          {isEditingPix && (
            <Modal
              isOpen={isEditingPix}
              onClose={() => setIsEditingPix(false)}
              title="Alterar Chave PIX do Desenvolvedor"
              size="sm"
            >
              <form onSubmit={handleSavePixKey} className="space-y-4 text-xs">
                <p className="text-slate-600 dark:text-slate-300">
                  Atualize a sua chave PIX para repasses e saques. Todas as solicitações de saque em análise e os próximos saques utilizarão esta nova chave.
                </p>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Nova Chave PIX (E-mail, CPF, Telefone ou Chave Aleatória)
                  </label>
                  <Input
                    value={editPixKeyInput}
                    onChange={(e) => setEditPixKeyInput(e.target.value)}
                    placeholder="ex: staelbarros48@gmail.com"
                    className="font-mono text-sm"
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Sua chave padrão configurada: <span className="font-mono font-bold text-slate-700 dark:text-slate-300">staelbarros48@gmail.com</span>
                  </p>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditingPix(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!editPixKeyInput.trim()}
                  >
                    Salvar Chave PIX
                  </Button>
                </div>
              </form>
            </Modal>
          )}
        </>
      )}
    </div>
  );
};

export const UserProfileView = React.memo(UserProfileViewBase);
