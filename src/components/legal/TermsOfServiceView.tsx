import React from 'react';
import {
  FileText,
  ShieldCheck,
  Scale,
  RefreshCw,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  UserCheck,
  Code,
  ShieldAlert,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';

interface TermsOfServiceViewProps {
  onBack?: () => void;
  onNavigateToPrivacy?: () => void;
}

export const TermsOfServiceView: React.FC<TermsOfServiceViewProps> = ({
  onBack,
  onNavigateToPrivacy,
}) => {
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
            Legal & Conformidade &rsaquo;
          </span>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Termos de Uso
          </span>
        </div>

        {onNavigateToPrivacy && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onNavigateToPrivacy}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
            rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
          >
            Ver Política de Privacidade
          </Button>
        )}
      </div>

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-6 sm:p-8 text-white shadow-xl border border-indigo-900/40">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="purple" className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
              <Scale className="w-3.5 h-3.5 mr-1" />
              Contrato de Intermediação Digital
            </Badge>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Última atualização: 2026
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Termos e Condições de Uso da App Store Premium
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Regras transparentes de compra e cancelamento de produtos digitais, garantias conforme o CDC,
            deveres de compradores e criadores, política de reembolso integral de 7 dias e padrões de conduta.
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
            O presente documento é uma minuta contratual orientadora estruturada para o ambiente da{' '}
            <strong>App Store Premium</strong>. <strong>Fica expressamente estabelecido que este texto e todas as suas cláusulas devem passar obrigatoriamente por revisão e validação jurídica especializada (assessoria de advocacia especializada em Direito Digital e do Consumidor) antes do lançamento comercial oficial da plataforma perante o público consumidor e desenvolvedores terceiros.</strong>
          </p>
        </div>
      </div>

      {/* Key Highlights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <RefreshCw className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Reembolso de 7 Dias (CDC)
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Direito de arrependimento integral de até 7 dias corridos assegurado pelo Artigo 49 do CDC com estorno direto.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Scale className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Modelo 80/20 Justo
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            80% do valor bruto gerado vai direto para o criador/estúdio, impulsionando a indústria independente.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Segurança & Proteção
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Transações processadas via Mercado Pago com criptografia bancária e proteção antifraude ativa.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Code className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Direitos Autorais Preservados
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Os desenvolvedores mantêm 100% da propriedade intelectual de seus jogos e softwares cadastrados.
          </p>
        </div>
      </div>

      {/* Main Legal Content Sections */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-8 text-slate-800 dark:text-slate-200 shadow-sm leading-relaxed text-sm">
        
        {/* Section 1 */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              1
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Objeto e Natureza da Plataforma
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            A <strong>App Store Premium</strong> atua como ecossistema tecnológico e marketplace digital intermediador de distribuição de aplicativos, softwares, utilitários e jogos digitais desenvolvidos por criadores independentes e estúdios registrados.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Ao se cadastrar, navegar ou adquirir qualquer item, você celebra um contrato vinculativo aceitando integralmente estes Termos de Uso. O modelo de intermediação comissionada adota como padrão <strong>80% (oitenta por cento)</strong> da receita líquida ao Desenvolvedor e <strong>20% (vinte por cento)</strong> à Plataforma a título de taxa de serviço de infraestrutura e hospedagem.
          </p>
        </section>

        {/* Section 2 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              2
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Regras de Compra e Cancelamento de Produtos Digitais (CDC)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Todas as relações de consumo estabelecidas na plataforma observam rigorosamente as disposições da <strong>Lei Federal nº 8.078, de 11 de setembro de 1990 (Código de Defesa do Consumidor - CDC)</strong> e o Decreto Federal nº 7.962/2013 (Comércio Eletrônico):
          </p>
          <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong>Disponibilização Imediata:</strong> As licenças dos produtos digitais adquiridos são disponibilizadas imediatamente na <em>Biblioteca Pessoal</em> do usuário após a confirmação do pagamento pelo gateway homologado Mercado Pago.
            </li>
            <li>
              <strong>Transparência de Preços:</strong> Todos os preços são exibidos em Reais (BRL - R$), incluindo eventuais taxas aplicáveis, descrição detalhada dos requisitos mínimos e permissões do aplicativo.
            </li>
            <li>
              <strong>Comprovante de Compra:</strong> O usuário recebe recibo e confirmação eletrônica no histórico de transações com ID único e registro de data e horário.
            </li>
          </ul>
        </section>

        {/* Section 3 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 font-extrabold text-xs flex items-center justify-center">
              3
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Política de Reembolso e Direito de Arrependimento de 7 Dias
            </h2>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 space-y-2 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
            <p className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Garantia Legal de Arrependimento (Artigo 49 do CDC):
            </p>
            <p>
              O consumidor tem o direito incondicional de desistir da compra e solicitar o <strong>reembolso integral (100%)</strong> de qualquer aplicativo, jogo ou assinatura digital dentro do prazo impreterível de <strong>7 (sete) dias corridos</strong> contados da data da aprovação do pagamento.
            </p>
          </div>
          <div className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Procedimento de Solicitação e Prazos de Estorno:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                O usuário deve acessar a aba <strong>Perfil &rsaquo; Histórico Financeiro / Biblioteca</strong> e clicar no botão <strong>"Solicitar Reembolso"</strong> ao lado do aplicativo desejado.
              </li>
              <li>
                A solicitação é registrada no sistema de forma transparente. Pagamentos efetuados via <strong>Pix</strong> são estornados de forma imediata ou em até 24 horas úteis para a chave/conta de origem.
              </li>
              <li>
                Pagamentos via <strong>Cartão de Crédito</strong> recebem a ordem de estorno transmitida à operadora do cartão através do Mercado Pago, com crédito na fatura seguinte ou subsequente conforme as políticas da administradora financeira.
              </li>
              <li>
                Ao ser concluído o reembolso, a respectiva licença é revogada e o produto é removido da biblioteca do comprador.
              </li>
            </ol>
          </div>
        </section>

        {/* Section 4 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              4
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Responsabilidades do Comprador (Consumidor)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Ao utilizar a plataforma, o usuário se compromete expressamente a:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li>
              Fornecer dados cadastrais autênticos, válidos e mantê-los atualizados;
            </li>
            <li>
              Zelar pela confidencialidade e segurança de suas credenciais de acesso (senha e autenticação via Firebase);
            </li>
            <li>
              Utilizar os softwares adquiridos exclusivamente para sua finalidade lícita, sendo vedada a engenharia reversa, redistribuição comercial não autorizada, compartilhamento de contas ou pirataria;
            </li>
            <li>
              Não realizar chargebacks (estornos fraudulentos) de má-fé junto a bancos em detrimento dos desenvolvedores após ter usufruído do produto.
            </li>
          </ul>
        </section>

        {/* Section 5 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              5
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Responsabilidades do Desenvolvedor (Criador)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            O desenvolvedor que publica produtos na App Store Premium responde diretamente perante os usuários e a lei pelas seguintes obrigações:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li>
              <strong>Autoria e Licenciamento:</strong> Garantir que é o legítimo autor ou titular dos direitos patrimoniais sobre o software, imagens, trilhas sonoras e marcas publicadas, isentando a plataforma de qualquer responsabilidade por violação de propriedade intelectual;
            </li>
            <li>
              <strong>Segurança e Integridade:</strong> Garantir a inexistência de malwares, adwares abusivos, spywares, mineradores de criptomoeda ou backdoors maliciosos no código distribuído;
            </li>
            <li>
              <strong>Suporte e Manutenção:</strong> Prestar suporte técnico razoável aos usuários adquirentes e corrigir falhas impeditivas ou vulnerabilidades conhecidas;
            </li>
            <li>
              <strong>Obrigações Fiscais:</strong> Declarar e recolher todos os tributos incidentes sobre os seus rendimentos de vendas recebidos via PIX (80%), conforme a legislação tributária brasileira.
            </li>
          </ul>
        </section>

        {/* Section 6 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 font-extrabold text-xs flex items-center justify-center">
              6
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Regras de Conduta e Padrões Comunitários
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            É terminantemente proibido a qualquer usuário ou desenvolvedor na plataforma:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <li>
              Publicar material pornográfico não consentido, incitação à violência, apologia a crimes ou discurso de ódio;
            </li>
            <li>
              Praticar spam, manipulação artificial de avaliações, resenhas falsas ou engenharia social;
            </li>
            <li>
              Tentar sobrecarregar os servidores da plataforma via ataques DoS/DDoS, scraping malicioso ou exploração de falhas técnicas;
            </li>
            <li>
              Utilizar a plataforma para lavagem de dinheiro, transações simuladas ou intermediações ilegais.
            </li>
          </ul>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
            A infração a qualquer dessas regras acarretará a suspensão imediata da conta, retenção cautelar de saldos ilícitos para apuração e comunicação às autoridades policiais e judiciais competentes.
          </p>
        </section>

        {/* Section 7 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              7
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Propriedade Intelectual e Licença de Uso
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            A marca, logotipos, layout, interface do usuário e código-fonte da <strong>App Store Premium</strong> são de titularidade exclusiva de seus mantenedores.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            A aquisição de um aplicativo ou jogo confere ao comprador uma licença pessoal, não exclusiva, intransferível e revogável de uso de software, não caracterizando transferência de código-fonte nem cessão patrimonial definitiva de direitos autorais.
          </p>
        </section>

        {/* Section 8 */}
        <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs flex items-center justify-center">
              8
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Legislação Aplicável e Foro de Eleição
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Estes Termos são regidos pelas leis da República Federativa do Brasil, em especial o Código de Defesa do Consumidor, o Marco Civil da Internet (Lei nº 12.965/2014) e a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Para dirimir quaisquer controvérsias oriundas deste instrumento, fica eleito o foro do domicílio do consumidor, em estrita observância ao princípio da facilitação da defesa dos direitos do consumidor em juízo.
          </p>
        </section>

        {/* Section 9: Legal Revision Confirmation */}
        <section className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2">
          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-indigo-500" />
            Cláusula de Validação Jurídica Prévia
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Reitera-se formalmente que antes de qualquer oferta pública em ambiente de produção comercial aberta, as minutas de termos de uso e política de privacidade serão submetidas à consultoria jurídica devidamente inscrita na Ordem dos Advogados do Brasil (OAB) para emissão de parecer e homologação definitiva de compliance.
          </p>
        </section>
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
          Dúvidas sobre os Termos de Uso? Entre em contato com nosso time de conformidade.
        </div>
        <div className="flex items-center gap-2">
          {onNavigateToPrivacy && (
            <Button
              variant="outline"
              size="sm"
              onClick={onNavigateToPrivacy}
              className="text-xs"
            >
              Política de Privacidade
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
