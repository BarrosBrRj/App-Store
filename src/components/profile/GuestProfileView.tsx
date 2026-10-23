import React, { useState } from 'react';
import {
  User,
  LogIn,
  ShieldCheck,
  Sparkles,
  Cloud,
  Code2,
  Lock,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../design-system/Button';

interface GuestProfileViewProps {
  onOpenAuth: () => void;
  onOpenCommission?: () => void;
  onNavigateToTab?: (tab: string) => void;
}

export const GuestProfileView: React.FC<GuestProfileViewProps> = ({
  onOpenAuth,
  onOpenCommission,
  onNavigateToTab,
}) => {
  const {
    loginWithGoogle,
    loginWithGoogleRedirect,
    loginAsTestUser,
    availableTestUsers,
    authError,
    authErrorDetails,
    clearAuthError,
  } = useAuth();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const devTestUser = availableTestUsers.find((u) => u.role === 'developer');
  const adminTestUser = availableTestUsers.find((u) => u.role === 'admin');

  const handleGoogleLogin = async () => {
    clearAuthError();
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch {
      // Handled in context
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-14 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex items-center gap-2 pb-1 border-b border-slate-200/80 dark:border-slate-800">
        <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
          <User className="w-4 h-4" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            Perfil & Conta
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gerencie sua identidade, sincronização e publicações na App Store Premium.
          </p>
        </div>
      </div>

      {/* Guest Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto border-2 border-slate-200 dark:border-slate-700">
          <User className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            Modo Visitante
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Você ainda não está conectado
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Faça login com sua Conta Google para sincronizar seus apps adquiridos, gerenciar seus favoritos na nuvem e publicar aplicativos como criador.
          </p>
        </div>

        {/* Primary Auth Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 max-w-md mx-auto">
          <Button
            variant="primary"
            size="md"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading}
            leftIcon={
              isGoogleLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )
            }
            className="w-full sm:w-auto font-bold px-6 shadow-md shadow-indigo-600/20"
          >
            {isGoogleLoading ? 'Autenticando...' : 'Conectar com Google'}
          </Button>

          <Button
            variant="outline"
            size="md"
            onClick={onOpenAuth}
            className="w-full sm:w-auto font-semibold px-6"
          >
            Entrar com E-mail
          </Button>
        </div>

        {authError && (
          <div className="text-left text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 p-3.5 rounded-2xl border border-rose-300 dark:border-rose-900 space-y-2 max-w-md mx-auto">
            <p className="font-semibold">{authError}</p>
            {authErrorDetails?.actionHint && (
              <p className="text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                💡 <strong>Dica:</strong> {authErrorDetails.actionHint}
              </p>
            )}
            {authErrorDetails?.code === 'auth/popup-blocked' && (
              <Button
                variant="accent"
                size="sm"
                onClick={loginWithGoogleRedirect}
                className="w-full text-xs font-semibold justify-center mt-1"
              >
                Tentar com Redirecionamento (Sem Pop-up)
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Account Benefits Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Cloud className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Sincronização em Nuvem
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Seus apps adquiridos e favoritos continuam com você em qualquer dispositivo ou navegador.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Code2 className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Publicação 80/20
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Publique seus próprios apps PWA e web e receba 80% das receitas com total transparência.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Segurança & Verificação
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Avalie aplicativos com segurança protegida por regras do Firebase Firestore.
          </p>
        </div>
      </div>

      {/* Quick Demo Access Bar for Fast Review */}
      <div className="bg-slate-100/80 dark:bg-slate-900/80 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            Acesso Rápido para Testes e Demonstração:
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {devTestUser && (
            <button
              onClick={() => loginAsTestUser(devTestUser.id)}
              className="text-xs px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition cursor-pointer shadow-xs"
            >
              Entrar como Criador / Desenvolvedor (Repasse 80%)
            </button>
          )}
          {adminTestUser && (
            <button
              onClick={() => loginAsTestUser(adminTestUser.id)}
              className="text-xs px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold transition cursor-pointer shadow-xs"
            >
              Entrar como Administrador
            </button>
          )}
        </div>
      </div>

      {/* Commission Transparency Callout (Informativo) & Legal Links */}
      <div className="text-center pt-2 space-y-2">
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          Modelo Sustentável: 80% repasse ao Desenvolvedor / 20% Plataforma
        </p>
        <div className="flex items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onNavigateToTab && onNavigateToTab('termos')}
            className="hover:text-indigo-600 dark:hover:text-indigo-400 underline cursor-pointer"
          >
            Termos de Uso (CDC)
          </button>
          <span>&bull;</span>
          <button
            type="button"
            onClick={() => onNavigateToTab && onNavigateToTab('privacidade')}
            className="hover:text-emerald-600 dark:hover:text-emerald-400 underline cursor-pointer"
          >
            Política de Privacidade (LGPD)
          </button>
        </div>
      </div>
    </div>
  );
};
