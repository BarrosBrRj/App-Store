import React from 'react';
import { ShieldCheck, HeartHandshake } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';

interface PlatformCommissionBannerProps {
  onOpenCommission?: () => void;
}

export const PlatformCommissionBanner: React.FC<PlatformCommissionBannerProps> = () => {
  const { platformConfig } = useDatabase();
  const creatorPercent = Math.round(platformConfig.defaultCommissionRateCreator * 100);
  const platformPercent = Math.round(platformConfig.defaultCommissionRatePlatform * 100);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-50/90 via-white to-emerald-50/70 dark:from-indigo-950/60 dark:via-slate-900 dark:to-emerald-950/40 p-5 border border-indigo-200/80 dark:border-indigo-500/20 shadow-md dark:shadow-xl transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-lg">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800/50">
              <HeartHandshake className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Modelo Justo aos Criadores
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">• PWA Mobile-First</span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            {creatorPercent}% para o Criador / {platformPercent}% para a Plataforma
          </h3>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Diferente das lojas convencionais com taxas de 30%, nós valorizamos desenvolvedores indie e estúdios independentes com até {creatorPercent}% de repasse limpo direto no Pix.
          </p>
          <ol className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-decimal list-inside space-y-0.5 pt-1">
            <li>Crie sua conta grátis e ative o perfil de criador</li>
            <li>Toque em "Enviar App/Jogo" e preencha a ficha (ícone, capturas, preço)</li>
            <li>A curadoria aprova e seu app entra na loja — postar é grátis</li>
            <li>Vendeu? Você fica com {creatorPercent}% e saca via Pix na Carteira (mín. R$ 50)</li>
          </ol>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open_submit_app'))}
            className="mt-2 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            Postar meu app grátis
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold shadow-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Repasse Transparente</span>
          </div>
        </div>
      </div>
    </div>
  );
};
