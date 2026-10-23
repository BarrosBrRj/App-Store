import React from 'react';
import {
  ShieldCheck,
  Scale,
  RefreshCw,
  Lock,
  ExternalLink,
  Sparkles,
  Heart,
  AlertTriangle,
  Code,
  CreditCard,
  FileText,
} from 'lucide-react';
import { AppStorePremiumLogo } from '../brand/AppStorePremiumLogo';

interface FooterProps {
  onSelectTab: (tab: string) => void;
  currentTab?: string;
}

export const Footer: React.FC<FooterProps> = ({ onSelectTab, currentTab }) => {
  return (
    <footer className="mt-12 border-t border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md pt-10 pb-20 sm:pb-12 text-slate-600 dark:text-slate-400 text-xs">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
        
        {/* Top Grid: Brand, Navigation, Legal & Compliance, Trust & Security */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Col 1: Brand & Proposition */}
          <div className="space-y-3 md:col-span-1">
            <div
              onClick={() => onSelectTab('hoje')}
              className="cursor-pointer inline-block group"
            >
              <AppStorePremiumLogo size="sm" showWordmark={true} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              O marketplace mobile-first de aplicativos e jogos digitais com o modelo mais justo do Brasil: 
              <span className="font-semibold text-indigo-600 dark:text-indigo-400"> 80% do valor bruto para os criadores</span>.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold text-[10px] border border-emerald-200 dark:border-emerald-800">
                <RefreshCw className="w-3 h-3" /> Reembolso 7 Dias (CDC)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold text-[10px] border border-blue-200 dark:border-blue-800">
                <ShieldCheck className="w-3 h-3" /> LGPD Ativa
              </span>
            </div>
          </div>

          {/* Col 2: Marketplace Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider">
              Navegação
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('hoje')}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer text-left"
                >
                  Destaques de Hoje
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('jogos')}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer text-left"
                >
                  Jogos Premium
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('apps')}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer text-left"
                >
                  Aplicativos & Utilitários
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('biblioteca')}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer text-left"
                >
                  Minha Biblioteca
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('carteira')}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer text-left"
                >
                  Carteira do Desenvolvedor (PIX)
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Legal & Regulatory (Highlighted requirement) */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-indigo-500" />
              Legal & Conformidade
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('termos')}
                  className={`font-semibold flex items-center gap-1.5 transition cursor-pointer text-left ${
                    currentTab === 'termos'
                      ? 'text-indigo-600 dark:text-indigo-400 underline'
                      : 'text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Termos de Uso</span>
                </button>
                <span className="text-[10px] text-slate-400 block ml-5">
                  Regras CDC, Reembolso 7 dias & Conduta
                </span>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('privacidade')}
                  className={`font-semibold flex items-center gap-1.5 transition cursor-pointer text-left ${
                    currentTab === 'privacidade'
                      ? 'text-emerald-600 dark:text-emerald-400 underline'
                      : 'text-slate-800 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Política de Privacidade</span>
                </button>
                <span className="text-[10px] text-slate-400 block ml-5">
                  LGPD, Dados Mercado Pago & Não Venda
                </span>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('termos')}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer text-left text-[11px]"
                >
                  Direito de Arrependimento (Art. 49 CDC)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTab('privacidade')}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer text-left text-[11px]"
                >
                  Exportação de Dados & Exclusão de Conta
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Trust, Gateways & Security */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-500" />
              Segurança & Pagamentos
            </h4>
            <div className="space-y-2 text-[11px] leading-relaxed">
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-blue-500" />
                  Mercado Pago Gateway
                </span>
                <p className="text-slate-500 dark:text-slate-400 text-[10px]">
                  Criptografia bancária PCI-DSS de ponta a ponta. A plataforma não armazena dados de cartão.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                  Firebase Auth & Regras
                </span>
                <p className="text-slate-500 dark:text-slate-400 text-[10px]">
                  Autenticação e controle de acesso estrito com isolamento por usuário.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mandatory Legal Review Banner in Footer */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-[11px] leading-relaxed">
            <span className="font-bold block sm:inline">Aviso de Governança & Minuta Jurídica: </span>
            Os textos e cláusulas dos Termos de Uso e da Política de Privacidade disponíveis no rodapé e no cadastro constituem a minuta regulatória da plataforma e devem passar obrigatoriamente por revisão jurídica especializada antes do lançamento comercial oficial da App Store Premium.
          </div>
        </div>

        {/* Bottom Bar: Copyright & CDC Legal disclaimer */}
        <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-500">
          <div>
            &copy; 2026 App Store Premium. Todos os direitos reservados.
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('termos')}
              className="hover:underline hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Termos de Uso (CDC)
            </button>
            <span>&bull;</span>
            <button
              type="button"
              onClick={() => onSelectTab('privacidade')}
              className="hover:underline hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              Política de Privacidade (LGPD)
            </button>
            <span>&bull;</span>
            <span>Brasil (BRL R$)</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
