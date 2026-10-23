import React, { useState } from 'react';
import {
  Wallet as WalletIcon,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Users,
  Code2,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  HelpCircle,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { DeveloperWalletView } from './DeveloperWalletView';
import { RequestDeveloperModal } from '../profile/RequestDeveloperModal';

interface DeveloperWalletPageProps {
  onNavigateToTab?: (tab: string) => void;
  onOpenAuth?: () => void;
}

export const DeveloperWalletPage: React.FC<DeveloperWalletPageProps> = ({
  onNavigateToTab,
  onOpenAuth,
}) => {
  const { currentUser, role, isAuthenticated, currentDeveloper, loginAsTestUser } = useAuth();
  const { platformConfig } = useDatabase();

  const [selectedDevId, setSelectedDevId] = useState<string>(() => {
    if (currentDeveloper?.id) return currentDeveloper.id;
    return 'dev-001';
  });

  const [isRequestDevOpen, setIsRequestDevOpen] = useState(false);

  const creatorRate = Math.round(platformConfig.defaultCommissionRateCreator * 100);
  const platformRate = Math.round(platformConfig.defaultCommissionRatePlatform * 100);

  const isCreatorAccount =
    role === 'developer' ||
    role === 'admin' ||
    currentUser?.id === 'user-001' ||
    currentUser?.id === 'user-admin-001' ||
    currentUser?.id === 'user-dev-001' ||
    currentUser?.email === 'alexstaelbarros@gmail.com' ||
    currentDeveloper?.id === 'dev-001' ||
    currentDeveloper?.id === 'dev-user-001';

  // Active developer profile to display
  const activeDevId = isCreatorAccount ? 'dev-001' : (currentDeveloper?.id || selectedDevId || 'dev-001');
  const activeDevName = isCreatorAccount
    ? 'Carlos Mendes & Alex Barros (Criador Oficial)'
    : currentDeveloper?.companyName ||
      (activeDevId === 'dev-001' ? 'Carlos Mendes & Alex Barros (Criador Oficial)' : 'Criador Independente');
  const activeDevEmail = isCreatorAccount
    ? 'alexstaelbarros@gmail.com'
    : currentDeveloper?.email || currentUser?.email || 'alexstaelbarros@gmail.com';

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 animate-in fade-in duration-200">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <button
            onClick={() => onNavigateToTab && onNavigateToTab('hoje')}
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Início</span>
          </button>
          <span>/</span>
          <button
            onClick={() => onNavigateToTab && onNavigateToTab('perfil')}
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
          >
            Meu Perfil
          </button>
          <span>/</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Carteira do Desenvolvedor
          </span>
        </div>

        {/* Demo Account Switcher Pill for reviewers/testers */}
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs shadow-xs">
          <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Alternar Conta:
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                loginAsTestUser('user-dev-001');
                setSelectedDevId('dev-001');
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                activeDevId === 'dev-001'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Carlos & Alex (Criador)
            </button>
            <button
              onClick={() => {
                loginAsTestUser('user-admin-001');
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                role === 'admin'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Carlos Mendes (Admin)
            </button>
            <button
              onClick={() => {
                loginAsTestUser('user-001');
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                role === 'user' && activeDevId !== 'dev-001'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Alex Barros
            </button>
          </div>
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold tracking-wide uppercase flex items-center gap-1.5">
                <WalletIcon className="w-3.5 h-3.5" />
                Painel Financeiro & Repasses
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-400 text-emerald-950 text-[11px] font-black tracking-wide">
                Repasse {creatorRate}% Criador / {platformRate}% Plataforma
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Carteira do Desenvolvedor
            </h1>

            <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed">
              Consulte seu saldo disponível para saque imediato, acompanhe saques pendentes em análise manual pela administração, e veja o extrato detalhado de vendas com divisão 80/20 garantida.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {role === 'user' && (
              <Button
                variant="outline"
                size="md"
                onClick={() => setIsRequestDevOpen(true)}
                className="bg-white/15 hover:bg-white/25 text-white border-white/30 text-xs"
                leftIcon={<Sparkles className="w-4 h-4" />}
              >
                Solicitar Selo Oficial
              </Button>
            )}
            <button
              onClick={() => onNavigateToTab && onNavigateToTab('perfil')}
              className="px-4 py-2.5 rounded-2xl bg-white text-slate-900 font-bold text-xs shadow-md hover:bg-emerald-50 transition cursor-pointer text-center"
            >
              Ir para Meu Perfil
            </button>
          </div>
        </div>
      </div>

      {/* Security & Payout Rules Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <DollarSign className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Saldo Disponível para Saque
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Disponível para solicitação via PIX instantâneo. O valor mínimo é R$ 50,00.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Aprovação 100% Manual
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Solicitações entram como pendentes e são auditadas manualmente pelo administrador contra fraudes.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Split Mercado Pago Transparente
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              80% repassado ao desenvolvedor e 20% retido para operação do marketplace.
            </p>
          </div>
        </div>
      </div>

      {/* Main Developer Wallet Component with Balances, Payout Button, and Split Sales */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
        <DeveloperWalletView
          developerId={activeDevId}
          developerName={activeDevName}
          developerEmail={activeDevEmail}
        />
      </div>

      {/* Modal to Request Official Developer Verification if not yet verified */}
      <RequestDeveloperModal
        isOpen={isRequestDevOpen}
        onClose={() => setIsRequestDevOpen(false)}
      />
    </div>
  );
};
