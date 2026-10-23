import React, { useState } from 'react';
import { ShieldCheck, Lock, Sparkles, LogIn, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../design-system/Button';
import { UserRole } from '../../types';

interface ProtectedRouteGuardProps {
  children: React.ReactNode;
  title: string;
  description: string;
  requiredRole?: UserRole;
  onOpenAuthModal?: () => void;
}

export const ProtectedRouteGuard: React.FC<ProtectedRouteGuardProps> = ({
  children,
  title,
  description,
  requiredRole,
  onOpenAuthModal,
}) => {
  const { currentUser, isAuthenticated, isLoadingAuth, role, loginWithGoogle, authError, clearAuthError, updateUserProfile } = useAuth();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);

  // Auth is still checking initial state
  if (isLoadingAuth) {
    return (
      <div className="py-16 flex flex-col items-center justify-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
        <p className="text-xs text-slate-500 dark:text-slate-400">Verificando credenciais seguras...</p>
      </div>
    );
  }

  // Not authenticated: Show protected barrier
  if (!isAuthenticated || !currentUser) {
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
      <div className="max-w-md mx-auto my-8 p-6 sm:p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800">
            <ShieldCheck className="w-3.5 h-3.5" /> Área Protegida
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
            {description}
          </p>
        </div>

        {authError && (
          <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-900/60 text-left">
            {authError}
          </div>
        )}

        <div className="space-y-3 pt-2">
          {/* Primary Action: Google Auth */}
          <button
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl font-semibold text-sm bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-100 dark:border-slate-700 shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {isGoogleLoading ? (
              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            ) : (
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
            )}
            <span>{isGoogleLoading ? 'Conectando ao Google...' : 'Entrar com Conta Google'}</span>
          </button>

          {/* Secondary: Email / Password modal */}
          {onOpenAuthModal && (
            <button
              onClick={onOpenAuthModal}
              className="w-full text-xs text-indigo-600 dark:text-indigo-400 hover:underline py-1 font-medium cursor-pointer"
            >
              Ou entrar com Email e Senha
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Autenticação criptografada via Firebase Auth & Firestore</span>
        </div>
      </div>
    );
  }

  // Role validation (e.g. requires developer role)
  if (requiredRole && role !== requiredRole && role !== 'admin') {
    const handleUpgradeToDev = async () => {
      setIsUpgrading(true);
      try {
        await updateUserProfile({ role: 'developer' });
      } finally {
        setIsUpgrading(false);
      }
    };

    return (
      <div className="max-w-md mx-auto my-8 p-6 sm:p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/50 flex items-center justify-center mx-auto">
          <Sparkles className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Acesso Restrito a Desenvolvedores
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Sua conta atual ({currentUser.email}) está configurada como <strong>Usuário</strong>. Para acessar ferramentas de publicação e receber 80% das receitas, ative seu perfil de criador.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleUpgradeToDev}
          disabled={isUpgrading}
          className="w-full justify-center"
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          {isUpgrading ? 'Ativando...' : 'Ativar Perfil de Criador / Dev (Gratuito)'}
        </Button>
      </div>
    );
  }

  return <>{children}</>;
};
