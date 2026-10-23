import React, { useState } from 'react';
import { Percent, ShieldAlert, Check, ShieldCheck, Lock } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';

interface CommissionConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommissionConfigModal: React.FC<CommissionConfigModalProps> = ({ isOpen, onClose }) => {
  const { platformConfig, updatePlatformCommission } = useDatabase();
  const { isAdmin } = useAuth();

  // Enforce minimum 20% on initial state
  const initialRate = Math.max(20, Math.round(platformConfig.defaultCommissionRatePlatform * 100));
  const [platformPct, setPlatformPct] = useState<number>(initialRate);
  const [simulationPrice, setSimulationPrice] = useState<number>(100);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const creatorPct = Math.min(80, 100 - platformPct);
  const creatorEarning = ((simulationPrice * creatorPct) / 100).toFixed(2);
  const platformEarning = ((simulationPrice * platformPct) / 100).toFixed(2);

  const handleSliderChange = (val: number) => {
    setErrorMessage(null);
    if (val < 20) {
      setErrorMessage('Trava de Segurança: A taxa da plataforma nunca pode ser inferior a 20%.');
      setPlatformPct(20);
      return;
    }
    setPlatformPct(val);
  };

  const handleSave = () => {
    if (!isAdmin) {
      setErrorMessage('Acesso Negado: Apenas a conta de Administrador tem permissão para alterar a taxa de comissão.');
      return;
    }

    if (platformPct < 20) {
      setErrorMessage('Ação Rejeitada: O sistema nunca permite que a plataforma receba menos de 20%. O valor foi mantido em 20%.');
      setPlatformPct(20);
      return;
    }

    try {
      updatePlatformCommission(platformPct);
      setSavedSuccess(true);
      setErrorMessage(null);
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao atualizar comissão.');
    }
  };

  const handleResetDefault = () => {
    setPlatformPct(20);
    setErrorMessage(null);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configuração de Comissão da Plataforma"
      subtitle="Exclusivo do Painel Administrativo — Regra de sustentabilidade do marketplace"
      maxWidth="md"
    >
      <div className="space-y-5 pt-1">
        {/* Security Lock Banner */}
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs">
          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block">Trava de Segurança Obrigatória (Mínimo de 20%)</span>
            <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
              Por regra inviolável de negócio, a plataforma <strong>NUNCA</strong> pode ficar com menos de 20% do valor de qualquer venda. Qualquer tentativa de configurar taxa inferior é automaticamente rejeitada pelo sistema.
            </p>
          </div>
        </div>

        {/* Error notification if triggered */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Non-admin alert */}
        {!isAdmin && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
            <span>Acesso Restrito: Apenas a conta de administrador pode alterar essas diretrizes.</span>
          </div>
        )}

        {/* Split Visualizer */}
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex justify-between items-center text-sm font-semibold">
            <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Criador / Dev: {creatorPct}%
            </span>
            <span className="text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              Plataforma: {platformPct}%
            </span>
          </div>

          {/* Segmented bar */}
          <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex p-0.5 border border-slate-300 dark:border-slate-700">
            <div
              className="bg-emerald-500 rounded-l-full transition-all duration-200"
              style={{ width: `${creatorPct}%` }}
            />
            <div
              className="bg-indigo-600 rounded-r-full transition-all duration-200"
              style={{ width: `${platformPct}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
            Padrão recomendado: <strong>80% Criador / 20% Plataforma</strong> (modelo sustentável e transparente)
          </p>
        </div>

        {/* Interactive Slider with minimum 20% lock */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label htmlFor="commission-range" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <span>Taxa da Plataforma (platform_fee_percentage)</span>
              <span className="text-[10px] font-normal text-amber-600 dark:text-amber-400 font-mono">(mín. 20%)</span>
            </label>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
              {platformPct}%
            </span>
          </div>
          <input
            id="commission-range"
            type="range"
            min="20"
            max="50"
            step="1"
            disabled={!isAdmin}
            value={platformPct}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none disabled:opacity-50"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span className="text-amber-600 dark:text-amber-400 font-semibold">20% (Mínimo Obrigatório)</span>
            <span>35% (Intermediário)</span>
            <span>50% (Teto Operacional)</span>
          </div>
        </div>

        {/* Live Simulator */}
        <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Simulação de Venda de Aplicativo:</span>
            <div className="flex items-center gap-1">
              <span className="text-slate-500 dark:text-slate-400">R$</span>
              <input
                type="number"
                min="1"
                max="999"
                value={simulationPrice}
                onChange={(e) => setSimulationPrice(Math.max(1, Number(e.target.value)))}
                className="w-16 bg-white dark:bg-slate-900 text-right px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400/80 block uppercase font-bold tracking-wider">
                Repasse Criador ({creatorPct}%)
              </span>
              <span className="text-base font-bold font-mono text-emerald-700 dark:text-emerald-400">
                R$ {creatorEarning}
              </span>
            </div>

            <div className="bg-indigo-50 dark:bg-indigo-950/40 p-2.5 rounded-lg border border-indigo-200 dark:border-indigo-800/40">
              <span className="text-[10px] text-indigo-700 dark:text-indigo-400/80 block uppercase font-bold tracking-wider">
                Taxa Plataforma ({platformPct}%)
              </span>
              <span className="text-base font-bold font-mono text-indigo-700 dark:text-indigo-300">
                R$ {platformEarning}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2">
          <Button
            variant="outline"
            size="md"
            onClick={handleResetDefault}
            disabled={!isAdmin}
            className="flex-1 text-xs"
          >
            Restaurar Padrão (20%)
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={handleSave}
            disabled={!isAdmin}
            className="flex-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
            leftIcon={savedSuccess ? <Check className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          >
            {savedSuccess ? 'Salvo com Sucesso!' : 'Salvar Regra de Comissão'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
