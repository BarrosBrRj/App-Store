import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Check,
  X,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  UserCheck,
  Package,
  Sparkles,
  ExternalLink,
  MessageSquare,
  Building,
  CreditCard,
  Layers,
  Percent,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';
import { AppItem, DeveloperApplication } from '../../types';

interface AdminCuratorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminCuratorModal: React.FC<AdminCuratorModalProps> = ({ isOpen, onClose }) => {
  const {
    apps,
    approveApp,
    rejectApp,
    developerApplications,
    approveDeveloperApplication,
    rejectDeveloperApplication,
    platformConfig,
    updatePlatformCommission,
  } = useDatabase();
  const { isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState<'apps' | 'developers' | 'commission'>('apps');
  const [rejectingAppId, setRejectingAppId] = useState<string | null>(null);
  const [appRejectReason, setAppRejectReason] = useState('');
  const [rejectingDevId, setRejectingDevId] = useState<string | null>(null);
  const [devRejectReason, setDevRejectReason] = useState('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Commission configuration state for admin panel
  const [adminPlatformPct, setAdminPlatformPct] = useState<number>(() =>
    Math.max(20, Math.round((platformConfig?.defaultCommissionRatePlatform ?? 0.20) * 100))
  );
  const [commissionSimulationPrice, setCommissionSimulationPrice] = useState<number>(100);
  const [commissionWarning, setCommissionWarning] = useState<string | null>(null);

  useEffect(() => {
    if (platformConfig?.defaultCommissionRatePlatform) {
      setAdminPlatformPct(Math.max(20, Math.round(platformConfig.defaultCommissionRatePlatform * 100)));
    }
  }, [platformConfig?.defaultCommissionRatePlatform]);

  // Filter apps pending review (or rejected for history)
  const pendingApps = apps.filter((a) => a.status === 'pending_review');
  const reviewedApps = apps.filter((a) => a.submitterUserId && a.status !== 'pending_review');

  // Filter developer applications
  const pendingDevs = developerApplications.filter((d) => d.status === 'pending');
  const reviewedDevs = developerApplications.filter((d) => d.status !== 'pending');

  const showNotification = (msg: string) => {
    setActionSuccessMessage(msg);
    setTimeout(() => setActionSuccessMessage(null), 3000);
  };

  const handleApproveApp = (appId: string, title: string) => {
    approveApp(appId);
    showNotification(`O app "${title}" foi aprovado e agora está publicado no catálogo oficial!`);
  };

  const handleConfirmRejectApp = () => {
    if (!rejectingAppId) return;
    const reason = appRejectReason.trim() || 'Conteúdo em desacordo com as diretrizes da plataforma.';
    rejectApp(rejectingAppId, reason);
    setRejectingAppId(null);
    setAppRejectReason('');
    showNotification('O app foi rejeitado e o usuário recebeu a notificação com a justificativa.');
  };

  const handleApproveDev = (appReq: DeveloperApplication) => {
    approveDeveloperApplication(appReq.id);
    showNotification(`A solicitação de ${appReq.companyName} (${appReq.userName}) foi aprovada com sucesso!`);
  };

  const handleConfirmRejectDev = () => {
    if (!rejectingDevId) return;
    const reason = devRejectReason.trim() || 'Critérios de aprovação não atingidos no momento.';
    rejectDeveloperApplication(rejectingDevId, reason);
    setRejectingDevId(null);
    setDevRejectReason('');
    showNotification('A solicitação foi recusada com justificativa enviada ao usuário.');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Painel de Moderação & Curadoria (Administrador)"
      subtitle="Avalie aplicativos submetidos por usuários e solicitações manuais de contas de desenvolvedor"
      maxWidth="2xl"
    >
      <div className="space-y-4 pt-1">
        {actionSuccessMessage && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs animate-in fade-in duration-200 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccessMessage}</span>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('apps')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'apps'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Apps para Avaliação</span>
            {pendingApps.length > 0 && (
              <span className="bg-amber-400 text-slate-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
                {pendingApps.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('developers')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'developers'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Solicitações de Desenvolvedor</span>
            {pendingDevs.length > 0 && (
              <span className="bg-amber-400 text-slate-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
                {pendingDevs.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('commission')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'commission'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            <Percent className="w-4 h-4" />
            <span>Regra de Comissão (Mín. 20%)</span>
          </button>
        </div>

        {/* TAB 1: APPS PENDING REVIEW */}
        {activeTab === 'apps' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
              <span>Fila de Análise ({pendingApps.length} pendente{pendingApps.length === 1 ? '' : 's'})</span>
              <span className="text-[11px]">Apps em análise não aparecem na loja pública</span>
            </div>

            {pendingApps.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Nenhum aplicativo pendente de análise
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Todas as submissões de usuários foram moderadas.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingApps.map((app) => (
                  <div
                    key={app.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/50 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={app.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
                          alt={app.title}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {app.title}
                            </h4>
                            <Badge variant="yellow" size="sm">
                              Em Análise
                            </Badge>
                            <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-400">
                              {app.type === 'game' ? 'Jogo' : 'Aplicativo'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                            {app.tagline}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                            <span>Submetido por: <strong className="text-slate-600 dark:text-slate-300">{app.submitterEmail || app.developerName}</strong></span>
                            <span>• Categoria: {app.categoryName}</span>
                            <span>• Downloads: <strong>{app.downloadsCount || 0}</strong></span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
                      <strong>Descrição:</strong> {app.description}
                    </div>

                    {/* Screenshots preview strip */}
                    {app.screenshots && app.screenshots.filter((s) => typeof s === 'string' && s.trim().length > 0).length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Capturas de tela anexadas ({app.screenshots.filter((s) => typeof s === 'string' && s.trim().length > 0).length}):
                        </span>
                        <div className="flex gap-2 overflow-x-auto pb-1.5 pt-0.5">
                          {app.screenshots
                            .filter((s) => typeof s === 'string' && s.trim().length > 0)
                            .map((s, sIdx) => (
                            <div key={sIdx} className="relative group shrink-0">
                              <img
                                src={s.trim()}
                                alt={`Captura ${sIdx + 1}`}
                                className="w-16 h-28 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = 'none';
                                }}
                              />
                              <span className="absolute bottom-1 left-1 text-[9px] bg-slate-900/80 text-white font-bold px-1 rounded">
                                #{sIdx + 1}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setRejectingAppId(app.id)}
                        leftIcon={<X className="w-3.5 h-3.5" />}
                        className="text-xs"
                      >
                        Rejeitar com Motivo
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApproveApp(app.id, app.title)}
                        leftIcon={<Check className="w-3.5 h-3.5" />}
                        className="text-xs bg-emerald-600 hover:bg-emerald-700"
                      >
                        Aprovar e Publicar no Catálogo
                      </Button>
                    </div>

                    {/* Reject Reason Form Drawer */}
                    {rejectingAppId === app.id && (
                      <div className="pt-3 border-t border-rose-200 dark:border-rose-900/50 space-y-2 animate-in fade-in duration-150">
                        <label className="text-xs font-semibold text-rose-700 dark:text-rose-400 block">
                          Motivo da Rejeição (o usuário receberá esta mensagem detalhada):
                        </label>
                        <textarea
                          rows={2}
                          value={appRejectReason}
                          onChange={(e) => setAppRejectReason(e.target.value)}
                          placeholder="Ex: Descrição insuficiente, links quebrados ou conteúdo não condizente..."
                          className="w-full bg-rose-50/50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-rose-500"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setRejectingAppId(null);
                              setAppRejectReason('');
                            }}
                            className="text-xs"
                          >
                            Cancelar
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={handleConfirmRejectApp}
                            className="text-xs"
                          >
                            Confirmar Recusa e Notificar
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Recently Reviewed Apps History */}
            {reviewedApps.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Histórico de Submissões Avaliadas ({reviewedApps.length})
                </h5>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {reviewedApps.map((ra) => (
                    <div
                      key={ra.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 text-xs border border-slate-200/60 dark:border-slate-800/60"
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={ra.iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80'}
                          alt={ra.title}
                          className="w-6 h-6 rounded-lg object-cover"
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{ra.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {ra.status === 'published' ? (
                          <Badge variant="green" size="sm">Aprovado / Publicado</Badge>
                        ) : (
                          <Badge variant="red" size="sm">Rejeitado</Badge>
                        )}
                        {ra.rejectionReason && (
                          <span className="text-[10px] text-slate-400 italic max-w-[150px] truncate" title={ra.rejectionReason}>
                            "{ra.rejectionReason}"
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DEVELOPER APPLICATIONS */}
        {activeTab === 'developers' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
              <span>Solicitações de Desenvolvedor Oficial ({pendingDevs.length} pendente{pendingDevs.length === 1 ? '' : 's'})</span>
              <span className="text-[11px]">Aprovação concede acesso ao Painel com repasse 80/20</span>
            </div>

            {pendingDevs.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Nenhuma solicitação de desenvolvedor pendente
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Todas as solicitações de contas oficiais foram revisadas.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingDevs.map((devReq) => (
                  <div
                    key={devReq.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {devReq.companyName}
                          </h4>
                          <Badge variant="yellow" size="sm">Aguardando Avaliação</Badge>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                          <p>Usuário solicitante: <strong>{devReq.userName}</strong> ({devReq.userEmail})</p>
                          <p>Chave PIX informada: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{devReq.pixKey}</strong></p>
                          {devReq.website && (
                            <p>Website: <a href={devReq.website} target="_blank" rel="noreferrer" className="text-indigo-600 underline">{devReq.website}</a></p>
                          )}
                        </div>
                      </div>
                    </div>

                    {devReq.bio && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        {devReq.bio}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setRejectingDevId(devReq.id)}
                        leftIcon={<X className="w-3.5 h-3.5" />}
                        className="text-xs"
                      >
                        Rejeitar Solicitação
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApproveDev(devReq)}
                        leftIcon={<Check className="w-3.5 h-3.5" />}
                        className="text-xs bg-indigo-600 hover:bg-indigo-700"
                      >
                        Aprovar como Desenvolvedor Oficial
                      </Button>
                    </div>

                    {/* Reject reason drawer */}
                    {rejectingDevId === devReq.id && (
                      <div className="pt-3 border-t border-rose-200 dark:border-rose-900/50 space-y-2 animate-in fade-in duration-150">
                        <label className="text-xs font-semibold text-rose-700 dark:text-rose-400 block">
                          Motivo da recusa para o usuário:
                        </label>
                        <textarea
                          rows={2}
                          value={devRejectReason}
                          onChange={(e) => setDevRejectReason(e.target.value)}
                          placeholder="Informe o motivo da não aprovação..."
                          className="w-full bg-rose-50/50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-rose-500"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setRejectingDevId(null);
                              setDevRejectReason('');
                            }}
                            className="text-xs"
                          >
                            Cancelar
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={handleConfirmRejectDev}
                            className="text-xs"
                          >
                            Confirmar Recusa
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Reviewed Devs history */}
            {reviewedDevs.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Histórico de Solicitações ({reviewedDevs.length})
                </h5>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {reviewedDevs.map((rd) => (
                    <div
                      key={rd.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 text-xs border border-slate-200/60 dark:border-slate-800/60"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {rd.companyName} ({rd.userName})
                      </span>
                      <div className="flex items-center gap-2">
                        {rd.status === 'approved' ? (
                          <Badge variant="green" size="sm">Aprovado Oficial</Badge>
                        ) : (
                          <Badge variant="red" size="sm">Recusado</Badge>
                        )}
                        {rd.rejectionReason && (
                          <span className="text-[10px] text-slate-400 italic max-w-[150px] truncate">
                            "{rd.rejectionReason}"
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: COMMISSION & PLATFORM FEE SETTINGS */}
        {activeTab === 'commission' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Política de Monetização & Repasse a Desenvolvedores
              </span>
              <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                Piso Mínimo Inviolável: 20%
              </span>
            </div>

            {/* Mandatory 20% Security Lock Banner */}
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold block">Trava de Segurança Inviolável (Mínimo de 20%)</span>
                <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                  Por regra de sustentabilidade e segurança de negócio, a plataforma <strong>NUNCA</strong> pode reter menos de 20% do valor de qualquer venda. Se qualquer usuário ou administrador tentar configurar <code>platform_fee_percentage</code> abaixo de 20, o sistema rejeitará automaticamente e manterá o piso de 20%.
                </p>
              </div>
            </div>

            {commissionWarning && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{commissionWarning}</span>
              </div>
            )}

            {/* Split Visualizer */}
            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  Repasse Criador / Dev: {Math.min(80, 100 - adminPlatformPct)}%
                </span>
                <span className="text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                  Retenção Plataforma: {adminPlatformPct}%
                </span>
              </div>

              {/* Segmented bar */}
              <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex p-0.5 border border-slate-300 dark:border-slate-700">
                <div
                  className="bg-emerald-500 rounded-l-full transition-all duration-200"
                  style={{ width: `${Math.min(80, 100 - adminPlatformPct)}%` }}
                />
                <div
                  className="bg-indigo-600 rounded-r-full transition-all duration-200"
                  style={{ width: `${adminPlatformPct}%` }}
                />
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Configuração ativa: <strong>{Math.min(80, 100 - adminPlatformPct)}% Criador / {adminPlatformPct}% Plataforma</strong>
              </p>
            </div>

            {/* Interactive Control */}
            <div className="space-y-2 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex justify-between items-center">
                <label htmlFor="admin-commission-range" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <span>Porcentagem da Plataforma (platform_fee_percentage)</span>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono">(mín. 20%)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="20"
                    max="50"
                    value={adminPlatformPct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val < 20) {
                        setCommissionWarning('A taxa não pode ser inferior a 20%. Ajustado para o mínimo de 20%.');
                        setAdminPlatformPct(20);
                      } else {
                        setCommissionWarning(null);
                        setAdminPlatformPct(Math.min(50, val));
                      }
                    }}
                    className="w-14 bg-slate-100 dark:bg-slate-800 text-right px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300"
                  />
                  <span className="text-xs font-bold text-slate-500">%</span>
                </div>
              </div>

              <input
                id="admin-commission-range"
                type="range"
                min="20"
                max="50"
                step="1"
                value={adminPlatformPct}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val < 20) {
                    setCommissionWarning('Trava de segurança: Mínimo obrigatório de 20%.');
                    setAdminPlatformPct(20);
                  } else {
                    setCommissionWarning(null);
                    setAdminPlatformPct(val);
                  }
                }}
                className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none"
              />

              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span className="text-amber-600 dark:text-amber-400 font-bold">20% (Piso Mínimo)</span>
                <span>35% (Intermediário)</span>
                <span>50% (Teto Seguro)</span>
              </div>
            </div>

            {/* Simulation */}
            <div className="bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Simulação de Venda no App:</span>
                <div className="flex items-center gap-1">
                  <span className="text-slate-500 dark:text-slate-400">R$</span>
                  <input
                    type="number"
                    min="1"
                    max="9999"
                    value={commissionSimulationPrice}
                    onChange={(e) => setCommissionSimulationPrice(Math.max(1, Number(e.target.value)))}
                    className="w-20 bg-white dark:bg-slate-900 text-right px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div className="bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 block uppercase font-bold tracking-wider">
                    Criador ({Math.min(80, 100 - adminPlatformPct)}%)
                  </span>
                  <span className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-400">
                    R$ {((commissionSimulationPrice * Math.min(80, 100 - adminPlatformPct)) / 100).toFixed(2)}
                  </span>
                </div>

                <div className="bg-indigo-50 dark:bg-indigo-950/40 p-2.5 rounded-lg border border-indigo-200 dark:border-indigo-800/40">
                  <span className="text-[10px] text-indigo-700 dark:text-indigo-400 block uppercase font-bold tracking-wider">
                    Plataforma ({adminPlatformPct}%)
                  </span>
                  <span className="text-sm font-bold font-mono text-indigo-700 dark:text-indigo-300">
                    R$ {((commissionSimulationPrice * adminPlatformPct) / 100).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAdminPlatformPct(20);
                  setCommissionWarning(null);
                }}
                className="flex-1 text-xs"
              >
                Restaurar Padrão (20%)
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  if (adminPlatformPct < 20) {
                    setCommissionWarning('Ação rejeitada: o sistema nunca permite menos de 20%. Mantendo 20%.');
                    setAdminPlatformPct(20);
                    return;
                  }
                  try {
                    updatePlatformCommission(adminPlatformPct);
                    showNotification(
                      `Regra salva com sucesso: ${adminPlatformPct}% plataforma / ${Math.min(
                        80,
                        100 - adminPlatformPct
                      )}% criador.`
                    );
                    setCommissionWarning(null);
                  } catch (err: any) {
                    setCommissionWarning(err.message || 'Erro ao salvar comissão.');
                  }
                }}
                leftIcon={<ShieldCheck className="w-4 h-4" />}
                className="flex-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Salvar Regra de Comissão
              </Button>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Fechar Painel
          </Button>
        </div>
      </div>
    </Modal>
  );
};
