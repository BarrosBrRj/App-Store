import React, { useState } from 'react';
import {
  Code2,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Building,
  Globe,
  CreditCard,
  FileText,
  Info,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Input } from '../../design-system/Input';
import { Textarea } from '../../design-system/Textarea';

interface RequestDeveloperModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

const RequestDeveloperModalBase: React.FC<RequestDeveloperModalProps> = ({
  isOpen,
  onClose,
  onSubmitted,
}) => {
  const { requestDeveloperAccount } = useDatabase();
  const { currentUser } = useAuth();

  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [bio, setBio] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentUser) {
      setError('Você precisa estar autenticado para solicitar o selo.');
      return;
    }
    if (!companyName.trim()) {
      setError('Informe o nome do Estúdio ou Empresa.');
      return;
    }
    if (!pixKey.trim()) {
      setError('Informe a Chave PIX para recebimento de repasses (80%).');
      return;
    }

    setIsSubmitting(true);
    try {
      requestDeveloperAccount({
        companyName: companyName.trim(),
        website: website.trim(),
        bio: bio.trim(),
        pixKey: pixKey.trim(),
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setIsSubmitting(false);
        onClose();
        if (onSubmitted) onSubmitted();
      }, 1800);
    } catch (err: unknown) {
      setIsSubmitting(false);
      const e = err as Error;
      setError(e.message || 'Erro ao enviar solicitação.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Solicitar Conta Oficial de Desenvolvedor"
      subtitle="Submeta sua solicitação para avaliação manual pelo Administrador."
      maxWidth="md"
    >
      {success ? (
        <div className="p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Solicitação Enviada!
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
            Sua solicitação foi registrada e será avaliada manualmente pelo administrador no painel de controle. Você receberá uma notificação assim que for avaliada.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Aprovação Manual Obrigatória</span>
              <span className="text-[11px] text-amber-800 dark:text-amber-300">
                O acesso completo ao Painel do Desenvolvedor (vendas, métricas e carteira com repasse 80/20) depende da validação manual do administrador.
              </span>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="Nome do Estúdio / Empresa Desenvolvedora *"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Ex: Horizon Interactive, Indie Studio..."
            required
          />

          <Input
            label="Chave PIX para Repasses Monetários (80%) *"
            value={pixKey}
            onChange={(e) => setPixKey(e.target.value)}
            placeholder="CPF, CNPJ, Email ou Chave Aleatória"
            required
          />

          <Input
            label="Website Oficial ou Portfólio (Opcional)"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://meuestudio.com"
          />

          <div>
            <Textarea
              label="Sobre o Estúdio / Histórico de Apps"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              placeholder="Descreva brevemente sua experiência criando PWAs, jogos ou aplicativos..."
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              {isSubmitting ? 'Enviando...' : 'Enviar Solicitação'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export const RequestDeveloperModal = React.memo(RequestDeveloperModalBase);
