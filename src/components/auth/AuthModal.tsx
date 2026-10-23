import React, { useState } from 'react';
import {
  User,
  ShieldCheck,
  Code,
  Check,
  Mail,
  Lock,
  ArrowRight,
  LogOut,
  KeyRound,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Input } from '../../design-system/Input';
import { Badge } from '../../design-system/Badge';
import { UserRole } from '../../types';
import { LegalModal } from '../legal/LegalModal';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToProfile?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onNavigateToProfile,
}) => {
  const {
    currentUser,
    loginWithGoogle,
    loginWithEmailPassword,
    registerWithEmailPassword,
    sendPasswordReset,
    logout,
    loginAsTestUser,
    availableTestUsers,
    authError,
    authErrorDetails,
    clearAuthError,
    loginWithGoogleRedirect,
  } = useAuth();

  type TabMode = 'google_quick' | 'email_login' | 'email_register' | 'forgot_password';
  const [tab, setTab] = useState<TabMode>('google_quick');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('user');
  const [regCompanyName, setRegCompanyName] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(true);

  // Legal modal state
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<'terms' | 'privacy'>('terms');

  // Forgot password form state
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const resetAll = () => {
    clearAuthError();
    setValidationError(null);
    setResetSent(false);
  };

  const handleGoogleLogin = async () => {
    resetAll();
    setIsLoading(true);
    try {
      await loginWithGoogle();
      onClose();
    } catch {
      // Handled in context
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAll();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setValidationError('Preencha email e senha.');
      return;
    }
    setIsLoading(true);
    try {
      await loginWithEmailPassword(loginEmail.trim(), loginPassword);
      onClose();
    } catch {
      // Handled in context
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAll();
    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      setValidationError('Preencha todos os campos obrigatórios.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setValidationError('As senhas não coincidem.');
      return;
    }
    if (regPassword.length < 6) {
      setValidationError('A senha deve possuir no mínimo 6 caracteres.');
      return;
    }
    if (!acceptTerms) {
      setValidationError('Você deve concordar com os Termos de Uso e a Política de Privacidade.');
      return;
    }

    setIsLoading(true);
    try {
      await registerWithEmailPassword(
        regEmail.trim(),
        regPassword,
        regName.trim(),
        regRole,
        regCompanyName.trim()
      );
      onClose();
    } catch {
      // Handled in context
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAll();
    if (!resetEmail.trim()) {
      setValidationError('Informe seu email cadastrado.');
      return;
    }
    setIsLoading(true);
    try {
      await sendPasswordReset(resetEmail.trim());
      setResetSent(true);
    } catch {
      // Handled in context
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleBadge = (userRole: UserRole) => {
    switch (userRole) {
      case 'admin':
        return (
          <Badge variant="warning">
            <ShieldCheck className="w-3 h-3" /> Admin
          </Badge>
        );
      case 'developer':
        return (
          <Badge variant="purple">
            <Code className="w-3 h-3" /> Criador / Dev
          </Badge>
        );
      default:
        return (
          <Badge variant="default">
            <User className="w-3 h-3" /> Usuário
          </Badge>
        );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Autenticação na App Store Premium"
      subtitle="Login seguro via Firebase Authentication, perfis e sincronização"
      maxWidth="md"
    >
      <div className="space-y-4 pt-1">
        {/* Navigation Tabs */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              setTab('google_quick');
              resetAll();
            }}
            className={`flex-1 py-1.5 px-2 font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              tab === 'google_quick'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Google & Teste
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('email_login');
              resetAll();
            }}
            className={`flex-1 py-1.5 px-2 font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              tab === 'email_login'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Email & Senha
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('email_register');
              resetAll();
            }}
            className={`flex-1 py-1.5 px-2 font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              tab === 'email_register'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Criar Conta
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('forgot_password');
              resetAll();
            }}
            className={`flex-1 py-1.5 px-2 font-semibold rounded-lg transition whitespace-nowrap cursor-pointer ${
              tab === 'forgot_password'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Recuperar
          </button>
        </div>

        {/* Global Error Banner */}
        {(authError || validationError) && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-900 rounded-2xl text-rose-800 dark:text-rose-200 text-xs space-y-2 animate-in fade-in">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="space-y-1">
                <span className="font-semibold block">{authError || validationError}</span>
                {authErrorDetails?.actionHint && (
                  <p className="text-[11px] text-rose-700 dark:text-rose-300 font-normal leading-relaxed">
                    💡 <strong>Ação recomendada:</strong> {authErrorDetails.actionHint}
                  </p>
                )}
              </div>
            </div>
            {authErrorDetails?.code === 'auth/popup-blocked' && (
              <button
                type="button"
                onClick={loginWithGoogleRedirect}
                className="w-full mt-1 py-1.5 px-3 rounded-lg bg-rose-600 text-white font-medium hover:bg-rose-700 text-xs transition cursor-pointer"
              >
                Tentar Login com Redirecionamento (Sem Pop-up)
              </button>
            )}
          </div>
        )}

        {/* Currently Logged In Banner */}
        {currentUser && (
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                alt={currentUser.name}
                className="w-10 h-10 rounded-full object-cover border border-indigo-400/40 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {currentUser.name}
                  </span>
                  {getRoleBadge(currentUser.role)}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">
                  {currentUser.email}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onNavigateToProfile && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onNavigateToProfile();
                  }}
                  className="text-xs py-1 px-2.5 h-auto"
                >
                  Meu Perfil
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                title="Sair"
                className="text-rose-600 dark:text-rose-400 text-xs py-1 px-2 h-auto"
              >
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* TAB 1: Google 1-Click + Rapid Test Switcher */}
        {tab === 'google_quick' && (
          <div className="space-y-4">
            {/* Primary Google Button */}
            <div className="bg-gradient-to-br from-indigo-50/50 to-blue-50/50 dark:from-indigo-950/20 dark:to-blue-950/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                  Login Rápido com Conta Google
                </h4>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Acesse sua biblioteca, salve favoritos e gerencie seus apps com a segurança do Firebase Authentication.
              </p>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl font-semibold text-xs bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-850 dark:text-slate-100 dark:border-slate-700 shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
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
                <span>{isLoading ? 'Conectando ao Google...' : 'Continuar com Google'}</span>
              </button>

              <p className="text-[10px] text-slate-500 dark:text-slate-400 text-center leading-tight">
                Ao continuar, você concorda com nossos{' '}
                <button
                  type="button"
                  onClick={() => {
                    setLegalModalTab('terms');
                    setIsLegalModalOpen(true);
                  }}
                  className="text-indigo-600 dark:text-indigo-400 font-semibold underline hover:text-indigo-700 cursor-pointer"
                >
                  Termos de Uso
                </button>{' '}
                (CDC) e{' '}
                <button
                  type="button"
                  onClick={() => {
                    setLegalModalTab('privacy');
                    setIsLegalModalOpen(true);
                  }}
                  className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-700 cursor-pointer"
                >
                  Política de Privacidade
                </button>{' '}
                (LGPD).
              </p>
            </div>

            {/* Quick Demo Switcher */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Simulação de Papéis (Ambiente de Teste)
                </span>
                <span className="text-[10px] text-slate-400">1 clique para alternar</span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {availableTestUsers.map((user) => {
                  const isSelected = currentUser?.id === user.id;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => {
                        loginAsTestUser(user.id);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/50'
                          : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                          alt={user.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {user.name}
                            </span>
                            {getRoleBadge(user.role)}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                            {user.email}
                          </span>
                        </div>
                      </div>
                      {isSelected ? (
                        <Check className="w-4 h-4 text-indigo-600 shrink-0 ml-2" />
                      ) : (
                        <span className="text-[11px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 shrink-0 ml-2">
                          Ativar
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Email & Password Login */}
        {tab === 'email_login' && (
          <form onSubmit={handleEmailLogin} className="space-y-3.5">
            <Input
              label="Endereço de E-mail"
              type="email"
              placeholder="seuemail@exemplo.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
            />

            <Input
              label="Senha"
              type="password"
              placeholder="Sua senha secreta"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
            />

            <div className="flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={() => setTab('forgot_password')}
                className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Esqueceu sua senha?
              </button>
              <button
                type="button"
                onClick={() => setTab('email_register')}
                className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
              >
                Não tem conta? Cadastre-se
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isLoading}
              className="w-full justify-center"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {isLoading ? 'Autenticando...' : 'Entrar com Email'}
            </Button>
          </form>
        )}

        {/* TAB 3: Email Registration */}
        {tab === 'email_register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <Input
              label="Nome Completo"
              placeholder="Ex: Carlos Albuquerque"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              required
            />

            <Input
              label="E-mail"
              type="email"
              placeholder="carlos@exemplo.com"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              required
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Senha (min. 6 car.)"
                type="password"
                placeholder="******"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />
              <Input
                label="Confirmar Senha"
                type="password"
                placeholder="******"
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tipo de Perfil
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('user')}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    regRole === 'user'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600'
                  }`}
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                    Usuário
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    Instalar e salvar apps
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRegRole('developer')}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    regRole === 'developer'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600'
                  }`}
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                    Criador (80%)
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    Publicar e monetizar
                  </span>
                </button>
              </div>
            </div>

            {regRole === 'developer' && (
              <Input
                label="Nome do Estúdio ou Empresa"
                placeholder="Ex: Aurora Games"
                value={regCompanyName}
                onChange={(e) => setRegCompanyName(e.target.value)}
              />
            )}

            {/* Terms of Use & Privacy Acceptance Checkbox */}
            <div className="pt-1.5 pb-0.5">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                />
                <span className="leading-tight text-[11px] text-slate-600 dark:text-slate-400">
                  Li e concordo com os{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setLegalModalTab('terms');
                      setIsLegalModalOpen(true);
                    }}
                    className="text-indigo-600 dark:text-indigo-400 font-semibold underline hover:text-indigo-700 cursor-pointer"
                  >
                    Termos de Uso
                  </button>{' '}
                  (regras CDC e reembolso de 7 dias) e a{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setLegalModalTab('privacy');
                      setIsLegalModalOpen(true);
                    }}
                    className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-700 cursor-pointer"
                  >
                    Política de Privacidade
                  </button>{' '}
                  (proteção LGPD).
                </span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isLoading}
              className="w-full justify-center mt-2"
            >
              {isLoading ? 'Criando Conta...' : 'Cadastrar e Iniciar Sessão'}
            </Button>
          </form>
        )}

        {/* TAB 4: Password Recovery */}
        {tab === 'forgot_password' && (
          <div className="space-y-4">
            <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Informe seu email cadastrado para receber um link seguro de recuperação e redefinição de senha enviado pelo Firebase Authentication.
            </div>

            {resetSent ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs space-y-2 text-center">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600 dark:text-emerald-400" />
                <p className="font-semibold">Email de recuperação enviado com sucesso!</p>
                <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                  Verifique sua caixa de entrada (e pasta de spam) para redefinir sua senha.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTab('email_login')}
                  className="mt-2 text-xs"
                >
                  Voltar ao Login
                </Button>
              </div>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3">
                <Input
                  label="E-mail Cadastrado"
                  type="email"
                  placeholder="seuemail@exemplo.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  disabled={isLoading}
                  className="w-full justify-center"
                  leftIcon={<KeyRound className="w-4 h-4" />}
                >
                  {isLoading ? 'Enviando email...' : 'Enviar Link de Recuperação'}
                </Button>
              </form>
            )}
          </div>
        )}

        {/* Footer Security Badge & Legal Links */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-1.5">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
            Firebase Auth + Regras Firestore
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLegalModalTab('terms');
                setIsLegalModalOpen(true);
              }}
              className="text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 underline cursor-pointer"
            >
              Termos (CDC)
            </button>
            <span>&bull;</span>
            <button
              type="button"
              onClick={() => {
                setLegalModalTab('privacy');
                setIsLegalModalOpen(true);
              }}
              className="text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 underline cursor-pointer"
            >
              Privacidade (LGPD)
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Legal Viewer Modal */}
      <LegalModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        initialTab={legalModalTab}
      />
    </Modal>
  );
};
