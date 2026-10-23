import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  Scale,
  X,
  ExternalLink,
  Check,
} from 'lucide-react';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { TermsOfServiceView } from './TermsOfServiceView';
import { PrivacyPolicyView } from './PrivacyPolicyView';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'terms' | 'privacy';
  onNavigateToTab?: (tab: string) => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms',
  onNavigateToTab,
}) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy'>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        activeTab === 'terms'
          ? 'Termos de Uso & Garantias CDC'
          : 'Política de Privacidade & LGPD'
      }
      subtitle="Documentação legal, direitos do consumidor e governança de dados"
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* Tab Switcher */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 font-bold rounded-lg transition cursor-pointer ${
              activeTab === 'terms'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Termos de Uso (CDC)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 font-bold rounded-lg transition cursor-pointer ${
              activeTab === 'privacy'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Política de Privacidade (LGPD)</span>
          </button>
        </div>

        {/* Scrollable Container with Legal Text */}
        <div className="max-h-[65vh] overflow-y-auto pr-1">
          {activeTab === 'terms' ? (
            <TermsOfServiceView
              onBack={onClose}
              onNavigateToPrivacy={() => setActiveTab('privacy')}
            />
          ) : (
            <PrivacyPolicyView
              onBack={onClose}
              onNavigateToTerms={() => setActiveTab('terms')}
            />
          )}
        </div>

        {/* Modal Bottom Bar */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 dark:text-slate-400 text-[11px]">
            {activeTab === 'terms'
              ? 'Proteção pelo Art. 49 do CDC com estorno em até 7 dias.'
              : 'Seus dados protegidos. Não vendemos dados a terceiros.'}
          </span>
          <Button
            variant="primary"
            size="sm"
            onClick={onClose}
            rightIcon={<Check className="w-4 h-4" />}
            className="text-xs"
          >
            Entendido e Concordo
          </Button>
        </div>
      </div>
    </Modal>
  );
};
