import React, { useState } from 'react';
import {
  AlertTriangle,
  X,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Globe,
  Key,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { firebaseWebConfig } from '../../lib/firebase';
import { Button } from '../../design-system/Button';

export const AuthErrorToast: React.FC = () => {
  const { authError, authErrorDetails, clearAuthError, loginWithGoogleRedirect } = useAuth();
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  if (!authError && !authErrorDetails) {
    return null;
  }

  const code = authErrorDetails?.code || 'UNKNOWN_ERROR';
  const friendlyMessage =
    authErrorDetails?.friendlyMessage || authError || 'Falha ao autenticar com o Google.';
  const actionHint = authErrorDetails?.actionHint;
  const currentDomain =
    authErrorDetails?.domain || (typeof window !== 'undefined' ? window.location.hostname : '');
  const rawMessage = authErrorDetails?.message || authError || '';

  const handleCopy = () => {
    const diagnosticReport = {
      firebaseErrorCode: code,
      friendlyMessage,
      rawMessage,
      currentHostname: currentDomain,
      currentUrl: typeof window !== 'undefined' ? window.location.href : '',
      configuredAuthDomain: firebaseWebConfig.authDomain,
      configuredProjectId: firebaseWebConfig.projectId,
      hasApiKey: Boolean(firebaseWebConfig.apiKey),
      timestamp: new Date().toISOString(),
    };

    try {
      navigator.clipboard.writeText(JSON.stringify(diagnosticReport, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const handleRedirectFallback = async () => {
    setIsRedirecting(true);
    try {
      await loginWithGoogleRedirect();
    } catch (e: any) {
      console.error('Redirect login error:', e);
      setIsRedirecting(false);
    }
  };

  return (
    <div
      role="alert"
      className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-[480px] z-[9999] animate-in slide-in-from-top-4 fade-in duration-300"
    >
      <div className="bg-white dark:bg-slate-900 border-2 border-rose-500/80 dark:border-rose-500/90 rounded-2xl shadow-2xl p-4 sm:p-5 space-y-3.5 backdrop-blur-md">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-900/60">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <span>Falha no Login com Google</span>
                <span className="text-[10px] font-mono font-normal px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  {code}
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Firebase Authentication &bull; {currentDomain}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={clearAuthError}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg transition cursor-pointer"
            title="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Friendly Message */}
        <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
          {friendlyMessage}
        </div>

        {/* Actionable Hint / Solution Box */}
        {actionHint && (
          <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Como resolver:</span>
            </div>
            <p className="text-[11px] leading-relaxed pl-5">{actionHint}</p>
          </div>
        )}

        {/* Fallback to Redirect button if popup was blocked */}
        {(code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') && (
          <Button
            variant="accent"
            size="sm"
            onClick={handleRedirectFallback}
            disabled={isRedirecting}
            className="w-full text-xs font-semibold justify-center"
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            {isRedirecting ? 'Redirecionando...' : 'Tentar com Redirecionamento (Sem Pop-up)'}
          </Button>
        )}

        {/* Technical Details Toggle */}
        <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
            className="flex items-center justify-between w-full text-[11px] font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          >
            <span>Diagnóstico Técnico Detalhado</span>
            {showTechnicalDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showTechnicalDetails && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-slate-900 text-slate-300 font-mono text-[10px] space-y-1 overflow-x-auto max-h-48 border border-slate-800">
              <div>
                <span className="text-slate-500">Erro:</span> {code}
              </div>
              <div>
                <span className="text-slate-500">Host Atual:</span> {currentDomain}
              </div>
              <div>
                <span className="text-slate-500">authDomain:</span> {firebaseWebConfig.authDomain || '(não configurado)'}
              </div>
              <div>
                <span className="text-slate-500">projectId:</span> {firebaseWebConfig.projectId || '(não configurado)'}
              </div>
              <div>
                <span className="text-slate-500">apiKey:</span> {firebaseWebConfig.apiKey ? `${firebaseWebConfig.apiKey.substring(0, 10)}...` : '(vazio)'}
              </div>
              <div className="pt-1 text-slate-400 break-all">
                <span className="text-slate-500">Mensagem Bruta:</span> {rawMessage}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="text-xs h-7 px-3"
            leftIcon={copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
          >
            {copied ? 'Copiado!' : 'Copiar Diagnóstico'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={clearAuthError}
            className="text-xs h-7 px-3"
          >
            Entendido
          </Button>
        </div>
      </div>
    </div>
  );
};
