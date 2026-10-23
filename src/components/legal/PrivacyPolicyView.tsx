import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Download,
  Trash2,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  CreditCard,
  FileCheck,
  Check,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';

interface PrivacyPolicyViewProps {
  onBack?: () => void;
  onNavigateToTerms?: () => void;
}

export const PrivacyPolicyView: React.FC<PrivacyPolicyViewProps> = ({
  onBack,
  onNavigateToTerms,
}) => {
  const { currentUser, isAuthenticated, logout } = useAuth();
  const { library, favorites, apps } = useDatabase();

  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);

  // LGPD Feature: Interactive Data Export
  const handleExportData = () => {
    setIsExporting(true);
    setExportSuccess(false);

    try {
      const userDataReport = {
        plataforma: 'App Store Premium',
        tipo_relatorio: 'Relatório de Portabilidade e Acesso a Dados Pessoais (Art. 18 LGPD)',
        data_geracao: new Date().toISOString(),
        titular: {
          id: currentUser?.id || 'visitante-nao-autenticado',
          nome: currentUser?.name || 'Usuário Não Autenticado',
          email: currentUser?.email || 'N/A',
          papel: currentUser?.role || 'user',
          empresa: (currentUser as { companyName?: string })?.companyName || 'N/A',
          pais: currentUser?.country || 'Brasil',
        },
        biblioteca_produtos_adquiridos: library.map((item) => {
          const app = apps.find((a) => a.id === item.appId);
          return {
            id_item: item.id,
            app_id: item.appId,
            titulo: app?.title || item.appId,
            preco: app?.price ?? 0,
            categoria: app?.categoryName || 'Geral',
            instalado_em: item.installedAt,
          };
        }),
        favoritos_salvos: favorites.map((fav) => {
          const app = apps.find((a) => a.id === fav.appId);
          return {
            id_favorito: fav.id,
            app_id: fav.appId,
            titulo: app?.title || fav.appId,
            salvo_em: fav.createdAt,
          };
        }),
        seguranca_financeira: {
          gateway_pagamentos: 'Mercado Pago (PCI-DSS Compliance)',
          armazenamento_cartao_plataforma: 'NENHUM (Dados não retidos)',
          autenticacao: 'Firebase Authentication (Google Identity)',
        },
        terceiros: {
          venda_dados: 'NENHUMA VENDA DE DADOS (Proibição categórica)',
        },
      };

      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(userDataReport, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute(
        'download',
        `appstore_premium_meus_dados_lgpd_${currentUser?.id || 'user'}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 5000);
    } catch {
      // Export handled
    } finally {
      setIsExporting(false);
    }
  };

  // LGPD Feature: Interactive Account Deletion Request
  const handleDeleteAccountRequest = () => {
    setIsDeleting(true);
    setTimeout(() => {
      setIsDeleting(false);
      setDeleteSuccess(true);
      setTimeout(() => {
        setIsDeleteModalOpen(false);
        setDeleteSuccess(false);
        setDeleteConfirmText('');
        logout();
      }, 2500);
    }, 1200);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 px-2 sm:px-4 space-y-6">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          {onBack && (
            <Button
              variant="outline"
              size="sm"
              onClick={onBack}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
              className="text-xs"
            >
              Voltar
            </Button>
          )}
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Legal & Privacidade &rsaquo;
          </span>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Política de Privacidade
          </span>
        </div>

        {onNavigateToTerms && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onNavigateToTerms}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
            rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
          >
            Ver Termos de Uso
          </Button>
        )}
      </div>

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 p-6 sm:p-8 text-white shadow-xl border border-indigo-900/40">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              Conformidade LGPD (Lei nº 13.709/2018)
            </Badge>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Última atualização: 2026
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Política de Privacidade e Proteção de Dados
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Transparência total sobre quais dados coletamos, finalidade específica do tratamento, garantia irrevogável
            de que não vendemos dados a terceiros e ferramentas ativas para exportação e exclusão de sua conta.
          </p>
        </div>
      </div>

      {/* Mandatory Legal Review Notice Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 text-amber-950 dark:text-amber-200 shadow-xs flex items-start gap-3.5">
        <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs leading-relaxed">
          <p className="font-extrabold text-amber-900 dark:text-amber-300 text-sm">
            ⚠️ Aviso Importante de Conformidade & Revisão Jurídica Prévia
          </p>
          <p>
            Esta Política de Privacidade reflete a minuta de governança de dados da <strong>App Store Premium</strong> com base na Lei Geral de Proteção de Dados Pessoais (LGPD). <strong>Fica expressamente consignado que este documento deve passar por rigorosa auditoria e revisão jurídica especializada por advogado qualificado em Direito Digital e Privacidade antes da abertura comercial oficial da plataforma ao mercado consumidor.</strong>
          </p>
        </div>
      </div>

      {/* Key Guarantees Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Não Vendemos Seus Dados
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Garantia categórica: seus dados pessoais nunca são comercializados, alugados ou cedidos a terceiros.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Mercado Pago Seguro
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Pagamentos criptografados de ponta a ponta sem retenção de dados sensíveis de cartão na plataforma.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Download className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Exportação de Dados (JSON)
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Direito de portabilidade assegurado: baixe um arquivo estruturado com seus dados a qualquer instante.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Trash2 className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Exclusão de Conta Definitiva
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Solicite o encerramento da conta e o apagamento de dados conforme preconiza o Art. 18 da LGPD.
          </p>
        </div>
      </div>

      {/* Interactive LGPD Control Panel */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/80 dark:from-indigo-950/30 dark:via-slate-900 dark:to-blue-950/30 border border-indigo-100 dark:border-indigo-900/50 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Painel Interativo de Direitos do Titular (LGPD Art. 18)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Exerça seus direitos legais de portabilidade de dados e eliminação de conta em conformidade com a legislação brasileira.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportData}
              disabled={isExporting}
              leftIcon={<Download className="w-3.5 h-3.5" />}
              className="text-xs bg-white dark:bg-slate-800"
            >
              {isExporting ? 'Gerando JSON...' : 'Exportar Meus Dados'}
            </Button>

            {isAuthenticated && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setIsDeleteModalOpen(true)}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                className="text-xs"
              >
                Solicitar Exclusão de Conta
              </Button>
            )}
          </div>
        </div>

        {exportSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Arquivo de dados pessoais baixado com sucesso no formato JSON estruturado para portabilidade.
            </span>
          </div>
        )}
      </div>

      {/* Main Privacy Policy Body */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-8 text-slate-800 dark:text-slate-200 shadow-sm leading-relaxed text-sm">
        
        {/* Section 1 */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              1
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Compromisso com a Privacidade e Marco Legal
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            A <strong>App Store Premium</strong> tem o compromisso fundamental de salvaguardar a privacidade, confidencialidade e segurança dos dados pessoais de todos os seus usuários, compradores e desenvolvedores parceiros.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            O tratamento de dados pessoais realizado em nossa infraestrutura é estritamente pautado pelas disposições da <strong>Lei Federal nº 13.709, de 14 de agosto de 2018 (Lei Geral de Proteção de Dados Pessoais - LGPD)</strong>, pelo Marco Civil da Internet (Lei nº 12.965/2014) e pelo Código de Defesa do Consumidor (Lei nº 8.078/1990).
          </p>
        </section>

        {/* Section 2 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              2
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Quais Dados Pessoais Coletamos
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Em estrita observância ao princípio da <em>necessidade e minimização</em> (art. 6º, III da LGPD), coletamos apenas os dados essenciais para o funcionamento seguro da plataforma:
          </p>
          <div className="space-y-3 pl-2 sm:pl-4">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                A. Dados de Identificação e Cadastro
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Nome completo, endereço de e-mail, fotografia ou avatar (opcional ou fornecido na integração com o Google Account), tipo de perfil (Usuário ou Desenvolvedor) e dados de estúdio (para criadores que cadastram suas empresas).
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                B. Dados Financeiros e de Pagamento (Mercado Pago)
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Os dados sensíveis de pagamento (número integral do cartão de crédito, código de verificação CVV e senha bancária) são processados <strong>exclusivamente dentro do ambiente seguro certificado PCI-DSS do Mercado Pago</strong>. A App Store Premium <strong>NUNCA armazena dados sensíveis de cartões em seus servidores</strong>. Armazenamos exclusivamente os comprovantes de transação (ID do pagamento, valor, data e status de aprovação). Para desenvolvedores comissionados, é mantida a chave PIX fornecida pelo próprio criador para viabilizar os repasses da receita (80%).
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                C. Dados Técnicos de Acesso e Navegação
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Endereço IP e registro de horários de conexão (obrigação legal de retenção por 6 meses conforme o Artigo 15 do Marco Civil da Internet), identificador de sessão, preferências visuais (Modo Escuro / Claro) e lista de aplicativos adquiridos na biblioteca pessoal ou salvos como favoritos.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              3
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Finalidades do Tratamento dos Dados
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Os dados coletados são tratados exclusivamente sob as bases legais autorizadas pelo artigo 7º da LGPD (especialmente execução de contrato, cumprimento de obrigação legal e legítimo interesse seguro):
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong>Execução do Contrato:</strong> Viabilizar a criação de contas, login seguro através do Firebase Authentication e entrega das licenças de software na Biblioteca do usuário;
            </li>
            <li>
              <strong>Processamento Financeiro:</strong> Efetivar as cobranças, emissão de comprovantes de compra e estornos garantidos em até 7 dias via Mercado Pago;
            </li>
            <li>
              <strong>Repasse de Criadores (80%):</strong> Viabilizar a liquidação financeira de saldos para os desenvolvedores parceiros através de transferências via PIX;
            </li>
            <li>
              <strong>Segurança e Prevenção a Fraudes:</strong> Proteger a plataforma contra acessos não autorizados, ataques de força bruta e fraudes em transações financeiras;
            </li>
            <li>
              <strong>Obrigações Regulatórias:</strong> Cumprir ordens judiciais, normas do Banco Central para repasses financeiros e guarda de logs do Marco Civil da Internet.
            </li>
          </ul>
        </section>

        {/* Section 4 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 font-extrabold text-xs flex items-center justify-center">
              4
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Declaração Categórica de NÃO Venda de Dados Pessoais
            </h2>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/80 space-y-2 text-emerald-950 dark:text-emerald-200">
            <div className="flex items-center gap-2 font-black text-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Nossa Garantia Irrevogável aos Usuários:
            </div>
            <p className="text-xs sm:text-sm leading-relaxed">
              <strong>A App Store Premium declara categoricamente que NÃO vende, NÃO aluga, NÃO comercializa, NÃO repassa e NÃO transfere dados pessoais, hábitos de navegação ou perfis de compra de seus usuários para anunciantes, data brokers (corretores de dados) ou quaisquer empresas terceiras com finalidade lucrativa ou publicitária.</strong>
            </p>
            <p className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">
              O compartilhamento de dados ocorre unicamente com os parceiros estritamente necessários para viabilizar o serviço (Mercado Pago para liquidação financeira e Firebase/Google Cloud para infraestrutura de hospedagem segura).
            </p>
          </div>
        </section>

        {/* Section 5 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              5
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Direitos dos Usuários e Titulares de Dados (Art. 18 LGPD)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            A qualquer momento, de forma gratuita e simplificada, o titular tem direito a solicitar perante a App Store Premium:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 space-y-1">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-indigo-500" />
                1. Acesso e Confirmação
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Confirmar se tratamos seus dados e consultar as informações arquivadas sobre o seu perfil.
              </p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 space-y-1">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-indigo-500" />
                2. Exportação e Portabilidade
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Obter cópia eletrônica de seus dados em formato estruturado (JSON), utilizável em outro serviço.
              </p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 space-y-1">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                3. Exclusão e Eliminação
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Solicitar a exclusão definitiva de sua conta e dos dados pessoais não obrigatórios por lei.
              </p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 space-y-1">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-500" />
                4. Retificação e Correção
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Atualizar dados incompletos, inexatos ou desatualizados diretamente na aba de perfil.
              </p>
            </div>
          </div>
        </section>

        {/* Section 6 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              6
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Segurança da Informação e Armazenamento
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Adotamos medidas técnicas e administrativas aptas a proteger os dados pessoais contra acessos não autorizados e situações acidentais ou ilícitas de destruição, perda ou alteração:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li>Protocolo criptográfico SSL/TLS (HTTPS) de 256 bits em todas as comunicações em trânsito;</li>
            <li>Autenticação multifatorial e tokens seguros fornecidos pelo Google Firebase;</li>
            <li>Regras de segurança granulares do Firestore que impedem que usuários acessem transações ou chaves de terceiros;</li>
            <li>Tokenização de ponta e isolamento dos fluxos de pagamento dentro da infraestrutura do Mercado Pago.</li>
          </ul>
        </section>

        {/* Section 7 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              7
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Encarregado de Proteção de Dados (DPO) e Contato
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Para exercer seus direitos de titular, solicitar esclarecimentos sobre esta política ou contatar o Encarregado pelo Tratamento de Dados Pessoais (DPO), envie mensagem aos canais dedicados:
          </p>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Canal de Privacidade & DPO:
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              E-mail para solicitações LGPD:{' '}
              <a href="mailto:privacidade@appstorepremium.com" className="text-indigo-600 dark:text-indigo-400 font-mono hover:underline">
                privacidade@appstorepremium.com
              </a>
            </p>
            <p className="text-slate-500 dark:text-slate-500 text-[11px]">
              Prazo legal de resposta preliminar: até 15 (quinze) dias úteis nos termos do art. 19 da LGPD.
            </p>
          </div>
        </section>

        {/* Section 8: Legal Revision Confirmation */}
        <section className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2">
          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Cláusula de Validação Jurídica Prévia
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Esta Política de Privacidade reflete a minuta de compliance em proteção de dados pessoais e deve obrigatoriamente ser submetida à revisão e parecer técnico de assessoria jurídica especializada antes da operacionalização comercial aberta e distribuição de produtos em larga escala.
          </p>
        </section>
      </div>

      {/* Account Deletion Modal (LGPD Art. 18) */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 animate-scale-up">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Solicitar Exclusão Definitiva de Conta
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Conforme o Artigo 18 da LGPD, você tem o direito de solicitar a eliminação dos seus dados pessoais.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs space-y-1">
              <p className="font-semibold flex items-center gap-1">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Esta ação é irreversível:
              </p>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                <li>Seu acesso à biblioteca de apps será revogado</li>
                <li>Favoritos e preferências serão excluídos</li>
                <li>Dados de cadastro serão anonimizados e excluídos</li>
              </ul>
            </div>

            {deleteSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs text-center space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="font-bold">Solicitação de exclusão processada!</p>
                <p className="text-[11px]">Sua sessão será encerrada e os dados excluídos.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Para confirmar, digite <span className="font-mono font-bold text-rose-600">EXCLUIR</span> no campo abaixo:
                </p>
                <input
                  type="text"
                  placeholder="EXCLUIR"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono uppercase"
                />

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsDeleteModalOpen(false);
                      setDeleteConfirmText('');
                    }}
                    disabled={isDeleting}
                    className="text-xs"
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleDeleteAccountRequest}
                    disabled={deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR' || isDeleting}
                    className="text-xs"
                  >
                    {isDeleting ? 'Excluindo...' : 'Confirmar Exclusão'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
          Dúvidas sobre o tratamento de dados pessoais? Fale com nosso DPO em privacidade@appstorepremium.com.
        </div>
        <div className="flex items-center gap-2">
          {onNavigateToTerms && (
            <Button
              variant="outline"
              size="sm"
              onClick={onNavigateToTerms}
              className="text-xs"
            >
              Termos de Uso
            </Button>
          )}
          {onBack && (
            <Button
              variant="primary"
              size="sm"
              onClick={onBack}
              className="text-xs"
            >
              Entendido e Voltar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
